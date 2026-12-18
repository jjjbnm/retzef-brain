import test from "node:test";
import assert from "node:assert/strict";
import { discoverAvailablePlugins } from "../brain/plugins/intelligence.js";

test("plugin discovery recommends only plugins supplied by the app", () => {
  const result = discoverAvailablePlugins("Build a website and deploy it", ["github", "vercel", "youtube"]);
  const ids = result.recommendations.map(item => item.id);
  assert.ok(ids.includes("vercel"));
  assert.ok(ids.includes("github"));
  assert.ok(!ids.includes("discord"));
  assert.equal(result.availableCount, 3);
});

test("plugin discovery understands Hebrew debugging tasks", () => {
  const result = discoverAvailablePlugins("תתקן באג בקוד בפרויקט", ["github", "youtube"]);
  assert.ok(result.recommendations.some(item => item.id === "github"));
});

test("plugin discovery can use app-specific plugin manifests", () => {
  const result = discoverAvailablePlugins("Fix a bug in my Unreal game", [{
    id: "my-unreal-tools", name: "Unreal Project Tools", description: "Inspect Unreal Engine projects and debug builds",
    capabilities: ["game-development", "build-debugging"],
    tools: [{ name: "inspect_project", description: "Inspect project files" }, { name: "review_build", description: "Review compiler errors" }]
  }]);
  assert.equal(result.recommendations[0].id, "my-unreal-tools");
  assert.equal(result.recommendations[0].tools.length, 2);
});

test("plugin discovery does not invent unavailable plugins", () => {
  const result = discoverAvailablePlugins("Deploy a website with Vercel", []);
  assert.deepEqual(result.recommendations, []);
});

test("plugin discovery validates task and manifest limits", () => {
  assert.throws(() => discoverAvailablePlugins("", []));
  assert.throws(() => discoverAvailablePlugins("Build", Array(101).fill("github")));
});
