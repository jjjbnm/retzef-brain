import { PLUGIN_PROVIDERS } from "./catalog.js";

const WORDS = /[\\p{L}\\p{N}][\\p{L}\\p{N}._-]*/gu;
const INTENTS = {
  website: ["website", "web", "site", "frontend", "landing", "אתר", "אתרים", "דף", "דפים"],
  app: ["app", "application", "mobile", "android", "ios", "אפליקציה", "אפליקציות"],
  code: ["code", "coding", "program", "software", "developer", "קוד", "תוכנה", "תכנות", "פיתוח"],
  debugging: ["bug", "debug", "error", "fix", "broken", "תקלה", "באג", "לתקן", "תיקון", "שגיאה"],
  repository: ["github", "git", "repo", "repository", "branch", "commit", "מאגר", "גיטהאב"],
  deployment: ["deploy", "deployment", "hosting", "publish", "production", "פריסה", "לפרסם", "אחסון"],
  game: ["game", "gaming", "unreal", "unity", "godot", "blueprint", "משחק", "משחקים", "מנוע"],
  plugin: ["plugin", "plugins", "extension", "integration", "פלאגין", "פלאגינים", "תוסף", "תוספים"],
  api: ["api", "endpoint", "backend", "server", "איי-פי-איי", "שרת", "ממשק"],
  video: ["youtube", "video", "channel", "סרטון", "סרטונים", "ערוץ"],
  social: ["tiktok", "discord", "social", "community", "טיקטוק", "דיסקורד", "קהילה"]
};

const CAPABILITY_HINTS = {
  website: ["website", "web", "frontend", "hosting", "deployment", "project-development", "repository", "github", "source-control"],
  app: ["app", "mobile", "application", "project-development"],
  code: ["code", "coding", "development", "project-development", "repository"],
  debugging: ["debug", "bug", "testing", "build-debugging", "code-review", "repository", "source-control"],
  repository: ["repository", "source-control", "github", "git"],
  deployment: ["deployment", "hosting", "vercel", "publish"],
  game: ["game", "game-development", "unreal", "blueprints", "cpp", "unity", "godot"],
  plugin: ["plugin", "plugin-development", "integration", "extension"],
  api: ["api", "backend", "server", "api-integration"],
  video: ["youtube", "video", "channel"],
  social: ["social", "tiktok", "discord", "community"]
};

function tokens(value) {
  return new Set((String(value || "").toLocaleLowerCase().match(WORDS) || []).map(x => {
    const word = x.replace(/[._-]/g, "");
    return /^[בלכמהוש][\u0590-\u05FF]{3,}$/.test(word) ? word.slice(1) : word;
  }));
}

function normalizeAvailable(availablePlugins) {
  const catalog = new Map(PLUGIN_PROVIDERS.map(provider => [provider.id, provider]));
  return availablePlugins.map(item => {
    if (typeof item === "string") return catalog.get(item) || null;
    if (!item || typeof item !== "object" || Array.isArray(item)) return null;
    const known = typeof item.id === "string" ? catalog.get(item.id) : null;
    return {
      ...(known || {}),
      id: String(item.id || known?.id || "").slice(0, 80),
      name: String(item.name || known?.name || item.id || "Plugin").slice(0, 100),
      description: String(item.description || known?.description || "").slice(0, 600),
      capabilities: Array.isArray(item.capabilities) ? item.capabilities.slice(0, 30).map(x => String(x).slice(0, 80)) : (known?.capabilities || []),
      tools: Array.isArray(item.tools) ? item.tools.slice(0, 50).map(tool => ({
        name: String(tool?.name || "").slice(0, 100),
        description: String(tool?.description || "").slice(0, 500)
      })).filter(tool => tool.name) : (known?.tools || [])
    };
  }).filter(plugin => plugin && plugin.id && plugin.name);
}

export function discoverAvailablePlugins(task, availablePlugins = []) {
  const query = String(task || "").trim();
  if (!query || query.length > 2000) throw new TypeError("Task must contain 1–2,000 characters.");
  if (!Array.isArray(availablePlugins) || availablePlugins.length > 100) throw new TypeError("availablePlugins must be an array with at most 100 entries.");
  const available = normalizeAvailable(availablePlugins);
  const taskWords = tokens(query);
  const intents = Object.entries(INTENTS).filter(([, words]) => words.some(word => taskWords.has(word.replace(/[._-]/g, ""))));
  const matchedIntents = intents.map(([intent]) => intent);
  const ranked = available.map(plugin => {
    const toolText = (plugin.tools || []).map(tool => `${tool.name || ""} ${tool.description || ""}`).join(" ");
    const descriptor = `${plugin.id} ${plugin.name} ${plugin.description || ""} ${(plugin.capabilities || []).join(" ")} ${toolText}`;
    const pluginWords = tokens(descriptor);
    let score = 0;
    for (const word of taskWords) if (pluginWords.has(word)) score += 1;
    for (const intent of matchedIntents) {
      const hints = CAPABILITY_HINTS[intent] || [];
      if (hints.some(hint => descriptor.toLocaleLowerCase().includes(hint))) score += 3;
      if (pluginWords.has(intent)) score += 2;
    }
    return { plugin, score };
  }).filter(item => item.score > 0).sort((a,b) => b.score - a.score || a.plugin.name.localeCompare(b.plugin.name)).slice(0, 8);
  return {
    task: query,
    matchedIntents,
    availableCount: available.length,
    recommendations: ranked.map(({plugin,score}) => ({
      id: plugin.id,
      name: plugin.name,
      description: plugin.description || "",
      score,
      tools: (plugin.tools || []).map(tool => ({name:tool.name,description:tool.description})),
      capabilities: plugin.capabilities || []
    })),
    note: "Only plugins supplied by the calling application were considered. Recommendations do not execute tools or grant permissions."
  };
}
