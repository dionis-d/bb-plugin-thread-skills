import React, { useEffect, useState } from "react";
import { definePluginApp, Markdown, useRpc } from "@get-bb/plugin-sdk/app";
import type { contract } from "./server";
import { formatRows } from "./tracker.mjs";

function Activity({threadId}: {threadId: string}) {
  const rpc = useRpc<typeof contract>();
  const [text, setText] = useState("");
  const [status, setStatus] = useState("Loading skill activity…");
  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    let after = 0;
    let requestSeq = 0;
    const rows: {name: string, state: string, seq: number}[] = [];
    async function refresh() {
      try {
        let more;
        do {
          const result = await rpc.call("page", {threadId, after, requestSeq});
          if (!active) return;
          rows.push(...result.rows);
          after = result.cursor;
          requestSeq = result.requestSeq;
          more = result.more;
        } while (more);
        setText(formatRows(threadId, rows));
        setStatus(rows.length ? "" : "No skill activity recorded.");
      } catch {
        if (active) setStatus("Couldn’t refresh skill activity. Retrying…");
      } finally {
        if (active) timer = setTimeout(refresh, 5000);
      }
    }
    void refresh();
    return () => { active = false; clearTimeout(timer); };
  }, [threadId, rpc]);
  return <section aria-label="Skills"><strong>Skills</strong>{status && <p>{status}</p>}{text && <Markdown content={text}/>}</section>;
}

export default definePluginApp(app => {
  app.slots.experimental_threadInfoSection({
    id: "skills", group: "skills",
    component: ({threadId}) => <Activity key={threadId} threadId={threadId}/>,
  });
});
