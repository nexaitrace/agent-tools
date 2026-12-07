# NexAITrace agent tools (MCP server)

[![NexAITrace agent tools MCP server](https://glama.ai/mcp/servers/nexaitrace/agent-tools/badge)](https://glama.ai/mcp/servers/nexaitrace/agent-tools)

Two free tools for people building AI agents, as an MCP server your coding agent (Claude Code, Cursor, VS Code
Copilot, Windsurf, Claude Desktop and others) can call directly. Everything runs on your machine; nothing is sent
anywhere.

| Tool | What it does |
|---|---|
| `convert_tool_definition` | Converts a tool (function-calling) definition between **OpenAI** Chat Completions, **OpenAI Responses API**, **Anthropic (Claude)**, **Google Gemini** and **MCP**, and checks it for problems each provider would reject or that make models call the tool badly: missing descriptions, invalid names, unsupported JSON Schema keywords, duplicate names. Give one tool or a list, in any of these formats. |
| `check_agent_trace` | Reads an **OpenTelemetry trace** of your agent (OTLP JSON, or the Python SDK's `ConsoleSpanExporter` output), splits it into runs and flags **silent failures**: answers cut off at the token limit, answers given after the last tool failed, likely loops, empty answers, and failures hidden inside a request that returned 200. Understands the GenAI semantic conventions and OpenInference, so traces from LangGraph, the OpenAI Agents SDK, CrewAI, LlamaIndex, Pydantic AI and Semantic Kernel work. Give the trace text or a file path. |

Both are read-only. The same code runs in the browser at [nexaitrace.com/tools](https://nexaitrace.com/tools/).

## Set up (Node 18 or newer)

**Claude Code**
```bash
claude mcp add nexaitrace-tools -- npx -y @nexaitrace/agent-tools
```

**Cursor** (`~/.cursor/mcp.json`), **Claude Desktop** (`claude_desktop_config.json`), **Windsurf** and most others:
```json
{
  "mcpServers": {
    "nexaitrace-tools": { "command": "npx", "args": ["-y", "@nexaitrace/agent-tools"] }
  }
}
```

**VS Code** (`.vscode/mcp.json`):
```json
{
  "servers": {
    "nexaitrace-tools": { "type": "stdio", "command": "npx", "args": ["-y", "@nexaitrace/agent-tools"] }
  }
}
```

On Windows, if `npx` isn't found, use `"command": "cmd", "args": ["/c", "npx", "-y", "@nexaitrace/agent-tools"]`.

## Try it on Glama

The server is listed on [Glama](https://glama.ai/mcp/servers/nexaitrace/agent-tools). There you can browse its tools,
check its quality score and test it online with the [MCP Inspector](https://glama.ai/mcp/inspector) before you
install anything.

## Try it

Ask your agent, for example:

- *"Convert the tools in `tools.py` to Anthropic's format and tell me what's wrong with them."*
- *"Make this OpenAI function definition work as an MCP tool."*
- *"Check `trace.json` for silent failures."* (export a trace with the OpenTelemetry Collector's file exporter, or
  copy the output of the Python `ConsoleSpanExporter`)

## For every run, in production

These tools check one definition or one trace at a time. [NexAITrace](https://nexaitrace.com) runs the same checks on
every agent run as it arrives, shows each run step by step with tokens and cost, groups failures into issues and
alerts your team. It is self-hosted (one container plus PostgreSQL in your own cloud), with a free Community edition.
Docs: [github.com/nexaitrace/docs](https://github.com/nexaitrace/docs).

## Develop

```bash
npm install
npm test        # starts the server over stdio and calls both tools
```

MIT licence. Made by NexSevai Technologies, India · hello@nexsevai.com
