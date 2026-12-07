// The two tools and the MCP server that offers them (started by ../server.js).
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

const require = createRequire(import.meta.url);
const schema = require("./schema.cjs");
const trace = require("./trace.cjs");
const { version } = require("../package.json");

const FORMAT_IDS = schema.FORMATS.map(([id]) => id); // openai, responses, anthropic, gemini, mcp

// Tool results are JSON text, so any MCP client can show and parse them.
function reply(data) {
  return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
}

function failure(message) {
  return { content: [{ type: "text", text: message }], isError: true };
}

export function convertToolDefinition({ definition, format }) {
  const result = schema.run(definition);
  const results = result.results
    .filter((r) => !format || r.format === format)
    .map((r) => ({ format: r.format, label: r.label, issues: r.issues.map(([level, message]) => ({ level, message })),
                   notes: r.notes, definition: JSON.parse(r.json) }));
  return { readAs: result.source, toolCount: result.tools.length, results };
}

export function checkAgentTrace(text) {
  const runs = trace.check(text);
  return {
    runCount: runs.length,
    silentFailures: runs.filter((r) => r.status === "silent").length,
    failed: runs.filter((r) => r.status === "failed").length,
    runs: runs.map(({ spans, flags, ...run }) => ({
      ...run, steps: spans.length,
      flags: flags.map(([code, title, detail]) => ({ code, title, detail })),
    })),
  };
}

export function createServer() {
  const server = new McpServer({ name: "nexaitrace-agent-tools", version });

  server.registerTool("convert_tool_definition", {
    title: "Convert and check a tool definition",
    description:
      "Convert an AI tool (function-calling) definition between OpenAI Chat Completions, OpenAI Responses API, " +
      "Anthropic (Claude), Google Gemini and MCP formats, and check it for problems each provider would reject or " +
      "that make models call the tool badly (missing descriptions, invalid names, unsupported JSON Schema keywords, " +
      "duplicate names). Accepts one tool or a list, written in any of these formats.",
    inputSchema: {
      definition: z.string().describe("The tool definition(s) as JSON text, in any supported format"),
      format: z.enum(FORMAT_IDS).optional()
        .describe("Only return this target format: " + FORMAT_IDS.join(", ") + ". Omit for all formats."),
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  }, async (args) => {
    try {
      return reply(convertToolDefinition(args));
    } catch (e) {
      return failure(e.message);
    }
  });

  server.registerTool("check_agent_trace", {
    title: "Find silent failures in an agent trace",
    description:
      "Read an OpenTelemetry trace of an AI agent (OTLP JSON, e.g. from the Collector's file exporter, or the " +
      "Python SDK's ConsoleSpanExporter output), split it into runs, and flag silent failures: answers cut off at " +
      "the token limit, answers given after the last tool failed, likely loops, empty answers, and failures hidden " +
      "inside a successful request. Understands GenAI semantic conventions and OpenInference (LangGraph, OpenAI " +
      "Agents SDK, CrewAI, LlamaIndex, Pydantic AI, Semantic Kernel). Give either the trace text or a file path.",
    inputSchema: {
      trace: z.string().optional().describe("The trace as text (OTLP JSON or console exporter output)"),
      path: z.string().optional().describe("Path to a local file containing the trace, instead of the text"),
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  }, async ({ trace: text, path }) => {
    try {
      if (!text && !path) return failure("Give the trace text (trace) or a file path (path).");
      return reply(checkAgentTrace(text || await readFile(path, "utf8")));
    } catch (e) {
      return failure(e.message);
    }
  });

  return server;
}
