// ============================================================
// db.js —— D1 读写 site_config
// ============================================================

import { DEFAULT_CONFIG } from "./default-config.js";

const legacyProjectNames = new Map([
  ["proj1", "分布式短链接 SaaS 平台"],
  ["proj1792132838535", "多 Agent 智能知识库平台"]
]);

/** 读取完整配置对象，不存在返回 null */
export async function readConfig(env) {
  const row = await env.DB.prepare(
    "SELECT data FROM site_config WHERE id = 1"
  ).first();
  if (!row) return null;
  try {
    const config = JSON.parse(row.data);
    if (!config || !Array.isArray(config.projects)) return config;

    // 更新旧站的项目文案，保留项目 ID 和后台维护的其他资料。
    if (config.profile?.name === "你的名字" &&
        config.projects.length === 1 &&
        config.projects[0]?.id === "proj1" &&
        config.projects[0].name === "项目名称") {
      return structuredClone(DEFAULT_CONFIG);
    }

    config.projects = config.projects.map((project) => {
      if (!project || legacyProjectNames.get(project.id) !== project.name) return project;
      const updated = DEFAULT_CONFIG.projects.find((item) => item.id === project.id);
      return { ...project, ...updated };
    });
    return config;
  } catch (e) {
    return null;
  }
}

/** 写入完整配置对象，返回写入后的配置 */
export async function writeConfig(env, config) {
  const json = JSON.stringify(config);
  await env.DB.prepare(
    "UPDATE site_config SET data = ?, updated_at = datetime('now') WHERE id = 1"
  ).bind(json).run();
  return config;
}

/** 若表为空则写入默认种子数据 */
export async function ensureSeed(env, defaultConfig) {
  const row = await env.DB.prepare("SELECT id FROM site_config WHERE id = 1").first();
  if (!row) {
    await env.DB.prepare(
      "INSERT INTO site_config (id, data, updated_at) VALUES (1, ?, datetime('now'))"
    ).bind(JSON.stringify(defaultConfig)).run();
  }
}
