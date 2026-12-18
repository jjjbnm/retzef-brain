import test from "node:test";
import assert from "node:assert/strict";
import { normalizeToolDefinitions, normalizeCalls } from "../brain/provider-adapter.js";

test("normalizeToolDefinitions accepts valid app-supplied function tools", () => {
  const tools = normalizeToolDefinitions([{ type: "function", function: { name: "github_read_file", description: "Read a file", parameters: { type: "object", properties: { path: { type: "string" } }, required: ["path"] } } }]);
  assert.equal(tools.length, 1);
  assert.equal(tools[0].function.name, "github_read_file");
});

test("normalizeToolDefinitions rejects malformed and excessive tool definitions", () => {
  assert.deepEqual(normalizeToolDefinitions([{ type: "function", function: { name: "bad name", parameters: { type: "object" } } }]), []);
  assert.deepEqual(normalizeToolDefinitions(Array(51).fill({ type: "function", function: { name: "x", parameters: { type: "object" } } })), []);
});

test("normalizeCalls extracts nested OpenAI provider function calls", () => {
  const args = JSON.stringify({ path: "README.md" });
  const calls = normalizeCalls({ choices: [{ message: { tool_calls: [{ id: "call_1", function: { name: "github_read_file", arguments: args } }] } }] });
  assert.equal(calls[0].name, "github_read_file");
  assert.equal(calls[0].arguments, args);
});
