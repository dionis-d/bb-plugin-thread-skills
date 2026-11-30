import { defineRpcContract, type BbPluginApi } from "@get-bb/plugin-sdk";
import { z } from "zod";
import { classify, formatRows } from "./tracker.mjs";

const pageInput = z.object({
  threadId: z.string().min(1).max(200),
  after: z.number().int().nonnegative(),
  requestSeq: z.number().int().nonnegative().default(0),
});
const evidence = z.object({
  name: z.string(),
  state: z.enum(["requested", "loaded", "failed"]),
  seq: z.number().int(),
  requestSeq: z.number().int(),
});

export const contract = defineRpcContract({
  page: {
    input: pageInput,
    output: z.object({rows: z.array(evidence), cursor: z.number(), requestSeq: z.number(), more: z.boolean()}),
  },
});

export default function register(bb: BbPluginApi) {
  async function page({threadId, after, requestSeq = 0}: z.input<typeof pageInput>, signal?: AbortSignal) {
    const events = await bb.sdk.threads.events.list({
      threadId, afterSeq: String(after), limit: "64", order: "asc", signal,
      types: ["client/turn/requested", "item/completed"],
    });
    const rows = events.flatMap(event => {
      if (event.type === "client/turn/requested") requestSeq = event.seq;
      return classify(event).map(row => ({...row, requestSeq}));
    });
    return {
      rows, requestSeq,
      cursor: events.at(-1)?.seq ?? after,
      more: events.length === 64,
    };
  }
  bb.rpc.register(contract, {page: input => page(input)});
  bb.cli.register({
    name: "thread-skills",
    summary: "List a thread's recorded skill activity",
    async run(argv, ctx) {
      if (argv.includes("--help")) return {exitCode: 0, stdout: "bb thread-skills [thread-id]"};
      const threadId = argv[0] ?? ctx.threadId;
      if (!threadId || argv.length > 1 || threadId.startsWith("-")) {
        return {exitCode: 1, stderr: "Use bb thread-skills [thread-id]."};
      }
      let after = 0;
      let requestSeq = 0;
      const rows = [];
      for (;;) {
        const result = await page({threadId, after, requestSeq}, ctx.signal);
        requestSeq = result.requestSeq;
        rows.push(...result.rows);
        if (rows.length > 500) rows.splice(0, rows.length - 500);
        if (!result.more) break;
        after = result.cursor;
      }
      return {exitCode: 0, stdout: formatRows(threadId, rows) || "No skill activity recorded."};
    },
  });
}
