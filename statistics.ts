type SkillState = "requested" | "loaded" | "failed";
type Row = {name: string, state: SkillState, seq: number, requestSeq: number};
type Snapshot = {
  after: number;
  requestSeq: number;
  totals: Record<SkillState, number>;
  rows: Row[];
};
type Page = (input: {threadId: string, after: number, requestSeq: number}) =>
  Promise<{rows: Row[], cursor: number, requestSeq: number, more: boolean}>;

const snapshots = new Map<string, Snapshot>();
const pending = new Map<string, Promise<Snapshot>>();

async function readActivity(threadId: string, page: Page): Promise<Snapshot> {
  const previous = snapshots.get(threadId);
  const totals = {...(previous?.totals ?? {requested: 0, loaded: 0, failed: 0})};
  let rows = previous?.rows ?? [];
  let after = previous?.after ?? 0;
  let requestSeq = previous?.requestSeq ?? 0;
  for (;;) {
    const result = await page({threadId, after, requestSeq});
    for (const row of result.rows) totals[row.state]++;
    if (result.rows.length) rows = rows.concat(result.rows).slice(-500);
    after = result.cursor;
    requestSeq = result.requestSeq;
    if (!result.more) break;
  }
  const snapshot = {after, requestSeq, totals, rows};
  snapshots.delete(threadId);
  snapshots.set(threadId, snapshot);
  if (snapshots.size > 20) snapshots.delete(snapshots.keys().next().value!);
  return snapshot;
}

export function cachedActivity(threadId: string) {
  return snapshots.get(threadId);
}

export function fetchActivity(threadId: string, page: Page) {
  let request = pending.get(threadId);
  if (!request) {
    request = readActivity(threadId, page).finally(() => pending.delete(threadId));
    pending.set(threadId, request);
  }
  return request;
}
