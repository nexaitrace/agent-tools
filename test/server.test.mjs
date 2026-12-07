// Starts the MCP server over stdio, as an AI agent would, and calls both tools:  npm test
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { after, before, test } from "node:test";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
let client;

before(async () => {
  client = new Client({ name: "test", version: "1.0.0" });
  await client.connect(new StdioClientTransport({ command: process.execPath, args: [here("../server.js")] }));
});
after(async () => client.close());

function data(result) {
  assert.ok(!result.isError, result.content[0].text);
  return JSON.parse(result.content[0].text);
}

const weatherOpenAI = JSON.stringify({
  type: "function",
  function: { name: "get_weather", description: "Current weather for a city",
              parameters: { type: "object", properties: { city: { type: "string" } }, required: ["city"] } },
});

test("the server offers both tools, marked read-only", async () => {
  const { tools } = await client.listTools();
  assert.deepEqual(tools.map((t) => t.name).sort(), ["check_agent_trace", "convert_tool_definition"]);
  for (const t of tools) assert.equal(t.annotations.readOnlyHint, true);
});

test("an OpenAI tool converts to every format", async () => {
  const out = data(await client.callTool({ name: "convert_tool_definition", arguments: { definition: weatherOpenAI } }));
  assert.equal(out.readAs, "openai");
  assert.deepEqual(out.results.map((r) => r.format), ["openai", "responses", "anthropic", "gemini", "mcp"]);
  const anthropic = out.results.find((r) => r.format === "anthropic").definition;
  assert.equal(anthropic.name, "get_weather");
  assert.deepEqual(anthropic.input_schema.required, ["city"]);
});

test("one target format only, with the problems found", async () => {
  const bad = JSON.stringify({ name: "get weather", input_schema: { type: "object", properties: {} } });
  const out = data(await client.callTool({ name: "convert_tool_definition",
                                           arguments: { definition: bad, format: "mcp" } }));
  assert.equal(out.results.length, 1);
  assert.equal(out.results[0].format, "mcp");
  assert.ok(out.results[0].issues.length > 0);
});

test("invalid JSON is a tool error, not a crash", async () => {
  const r = await client.callTool({ name: "convert_tool_definition", arguments: { definition: "{nope" } });
  assert.equal(r.isError, true);
  assert.match(r.content[0].text, /valid JSON/);
});

test("the example trace: three runs, two silent failures, read from a file path", async () => {
  const out = data(await client.callTool({ name: "check_agent_trace",
                                           arguments: { path: here("example-trace.json") } }));
  assert.equal(out.runCount, 3);
  assert.equal(out.silentFailures, 2);
  const titles = out.runs.flatMap((r) => r.flags.map((f) => f.title));
  assert.ok(titles.some((t) => /cut off/i.test(t)));
  assert.ok(titles.some((t) => /after its last tool failed/i.test(t)));
});

test("a trace needs text or a path", async () => {
  const r = await client.callTool({ name: "check_agent_trace", arguments: {} });
  assert.equal(r.isError, true);
});
