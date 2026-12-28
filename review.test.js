import test from "node:test";
import assert from "node:assert/strict";
import { reconcile, sample } from "./src/rules.js";
import { server } from "./server.js";
const row = (s) => reconcile(sample.split("\n")[0] + "\nA,B," + s)[0];
for (const [input, result] of [
  ["0.05,10,0.01", 1],
  ["1,0,0", 0],
  ["99,100,99", 9900],
  ["1.11,10,0.11", 11],
  ["1,,0", null],
  ["-1,10,0", null],
  ["10,101,0", null],
  ["10,10,", null],
  ["0,10,0", null],
  ["1.111,10,0", null],
])
  test(input, () => assert.equal(row(input).expected, result));
test("duplicate flags both rows", () =>
  assert.equal(
    reconcile(sample + "\nAB-1042,B,200,10,20").filter((x) =>
      x.issue.startsWith("Duplicate"),
    ).length,
    2,
  ));
test("sample variances", () =>
  assert.deepEqual(
    reconcile(sample).map((x) => x.delta),
    [6250, 0, null, 0, 0, -600, 0, 0],
  ));
test("schema", () => assert.throws(() => reconcile("bad")));
test("API parity and errors", async (t) => {
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => server.close());
  const post = (body) =>
    fetch("http://127.0.0.1:" + server.address().port + "/api/reconcile", {
      method: "POST",
      body,
    });
  assert.deepEqual(await (await post(sample)).json(), reconcile(sample));
  assert.equal((await post("bad")).status, 400);
});
