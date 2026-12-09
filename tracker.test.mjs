import assert from "node:assert/strict";
import test from "node:test";
import {classify} from "./tracker.mjs";
import register from "./server.ts";

function command(command, aggregatedOutput, status = "completed") {
  return classify({seq: 4, type: "item/completed", data: {
    item: {type: "commandExecution", command, aggregatedOutput, status},
  }});
}

test("a later command failure preserves a verified read", () => {
  const rows = command("Get-Content .agents/skills/afk/SKILL.md; exit 1", "---\nname: afk\n---", "failed");
  assert.deepEqual(rows, [{name: "afk", state: "loaded", seq: 4}]);
});

test("a failed launch marks each attempted read", () => {
  const rows = command("cat skills/a/SKILL.md; cat skills/b/SKILL.md", "Failed to create unified exec process", "failed");
  assert.deepEqual(rows.map(r => [r.name,r.state]), [["a","failed"],["b","failed"]]);
});

test("incidental paths and ambiguous compound reads do not count", () => {
  assert.deepEqual(command("git status", "M .agents/skills/a/SKILL.md"), []);
  assert.deepEqual(command("Get-Content skills/a/SKILL.md; echo ok", "ok"), []);
});

test("shell comments are not read operands", () => {
  assert.deepEqual(command("Get-Content notes.txt # skills/unused/SKILL.md", "notes"), []);
  assert.deepEqual(command("cat notes.txt # ; cat skills/unused/SKILL.md", "---\nname: unused\n---"), []);
  const rows = command("Get-Content -LiteralPath 'my # skills/afk/SKILL.md' # retry", "instructions");
  assert.deepEqual(rows, [{name: "afk", state: "loaded", seq: 4}]);
});

test("a failed single-file Get-Content -Raw read records the attempt", () => {
  const rows = command("Get-Content -Raw skills/example/SKILL.md", "Cannot find path", "failed");
  assert.deepEqual(rows, [{name: "example", state: "failed", seq: 4}]);
});

test("requests, direct instruction blocks and native skill calls", () => {
  const mention = source => ({resource: {source, kind:"command", name:"ask-matt"}});
  const request = {seq: 1, type: "client/turn/requested", data: {input: [
    {type:"text", text:"/ask-matt", mentions:[mention("provider"),mention("skill")]},
    {type:"text", text:"<skill><name>ask-matt</name><path>skills/ask-matt/SKILL.md</path>Instructions</skill>"},
  ]}};
  assert.deepEqual(classify(request).map(r => r.state), ["requested","loaded"]);
  const native = {seq: 2, type: "item/completed", data: {item: {
    type:"toolCall", tool:"Skill", status:"completed", arguments:{skill:"ask-matt"},
  }}};
  assert.deepEqual(classify(native), [{seq:2,name:"ask-matt",state:"loaded"}]);
});

test("the CLI and panel RPC page through the same evidence", async () => {
  let cli, rpc;
  const events = Array.from({length:65}, (_,i) => ({seq:i+1, type:"item/completed", data:{item:{
    type:"fileRead", status:"completed", path:"skills/example/SKILL.md",
  }}}));
  events.unshift({seq: 1, type:"client/turn/requested", data:{input:[]}});
  events.forEach((e,i) => {e.seq = i + 1;});
  register({
    cli:{register: value => {cli=value;}},
    rpc:{register: (_, handlers) => {rpc=handlers;}},
    sdk:{threads:{events:{list: async ({afterSeq,limit}) => events.filter(e => e.seq > Number(afterSeq)).slice(0,Number(limit))}}},
  });
  const first = await rpc.page({threadId:"thr_test",after:0});
  assert.equal(first.more,true);
  const last = await rpc.page({threadId:"thr_test",after:first.cursor,requestSeq:first.requestSeq});
  assert.equal(last.more,false);
  assert.deepEqual(last.rows.at(-1), {name:"example",state:"loaded",seq:66,requestSeq:1});
  const report = await cli.run([], {threadId:"thr_test"});
  assert.equal(report.stdout.split("\n").length,65);
  assert.match(report.stdout, /event 66 · @thread:thr_test#msg=1$/);
});

test("manual statistics share a fetch and resume from the last complete scan", async () => {
  const {cachedActivity, fetchActivity} = await import("./statistics.ts");
  const id = "test-statistics";
  const calls = [];
  const page = async ({after, requestSeq}) => {
    calls.push([after, requestSeq]);
    return {cursor: after + 1, requestSeq: 10, more: after === 0,
      rows: [{seq: after + 1, requestSeq: 10, name: "example", state: "loaded"}]};
  };
  assert.equal(cachedActivity(id), undefined);
  const pending = fetchActivity(id, page);
  assert.equal(fetchActivity(id, page), pending);
  const initial = await pending;
  assert.equal(initial.totals.loaded, 2);
  assert.deepEqual(calls, [[0, 0], [1, 10]]);
  await assert.rejects(fetchActivity(id, async input => {
    if (input.after === 3) throw new Error("interrupted");
    return {...await page(input), more: true};
  }));
  assert.equal(cachedActivity(id), initial);
  const latest = await fetchActivity(id, page);
  assert.deepEqual(calls.slice(-2), [[2, 10], [2, 10]]);
  assert.equal(latest.totals.loaded, 3);
  assert.equal(cachedActivity("another-thread"), undefined);
});
