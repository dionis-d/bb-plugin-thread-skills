import React, { useState } from "react";
import { definePluginApp, Markdown, useBbContext, useRpc } from "@get-bb/plugin-sdk/app";
import type { contract } from "./server";
import { formatRows } from "./tracker.mjs";

import { cachedActivity, fetchActivity } from "./statistics";

function Activity({threadId, details = false}: {threadId: string, details?: boolean}) {
  const rpc = useRpc<typeof contract>();
  const [snapshot, setSnapshot] = useState(() => cachedActivity(threadId));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  async function refresh() {
    setLoading(true);
    setError(false);
    try {
      setSnapshot(await fetchActivity(threadId, input => rpc.call("page", input)));
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }
  return <section aria-label="Skill statistics">
    <strong>Skill statistics</strong>
    <button type="button" disabled={loading} onClick={refresh}>
      {loading ? "Fetching…" : snapshot ? "Refresh statistics" : "Fetch statistics"}
    </button>
    {error && <p role="alert">Could not fetch skill activity. Try again.</p>}
    {snapshot && <p aria-live="polite">{snapshot.totals.requested} requested · {snapshot.totals.loaded} loaded · {snapshot.totals.failed} failed</p>}
    {details && snapshot && <Markdown content={formatRows(threadId, snapshot.rows) || "No skill activity recorded."}/>}
  </section>;
}

function SidebarStatistics() {
  const {threadId} = useBbContext();
  return threadId ? <Activity key={threadId} threadId={threadId}/> : <p>Open a thread to fetch its skill statistics.</p>;
}

export default definePluginApp(app => {
  app.experimental_sidebarFooter.register({
    id: "statistics", kind: "disclosure", icon: "Activity",
    label: "Skill statistics", component: SidebarStatistics,
  });
  app.slots.experimental_threadInfoSection({
    id: "skills", group: "skills",
    component: ({threadId}) => <Activity key={threadId} threadId={threadId} details/>,
  });
});
