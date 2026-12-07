#!/usr/bin/env node
// NexAITrace agent tools: an MCP server (stdio) with two tools for AI agent developers.
//   convert_tool_definition  convert a tool definition between OpenAI, Anthropic, Gemini and MCP, and check it
//   check_agent_trace        find silent failures in an OpenTelemetry trace of an AI agent
// Everything runs locally; nothing is sent anywhere. The same code runs in the browser at nexaitrace.com/tools.

import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createServer } from "./lib/tools.js";

await createServer().connect(new StdioServerTransport());
