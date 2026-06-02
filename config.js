/**
 * 配置 — 支持本地运行和 GitHub Actions
 * 
 * 敏感数据读取环境变量（GitHub Secrets）：
 *   GMAIL_USER, GMAIL_PASS
 *   PATREON_TOKEN
 * 
 * 本地运行 fallback 到 config.js 内的值
 */

// 敏感数据：优先从环境变量读取，其次 hardcode（本地使用）
const GMAIL_USER = process.env.GMAIL_USER || 'cui.yujun0528@gmail.com';
const GMAIL_PASS = process.env.GMAIL_PASS || 'lbqvjnwdcwgptxdt';
const PATREON_TOKEN = process.env.PATREON_TOKEN || '5aS7CLIoS-w9I49_LHWTuA29TPYLsp21B1KwC4FsyCo';

module.exports = {
  gmail: {
    user: GMAIL_USER,
    pass: GMAIL_PASS,
  },
  
  patreon: {
    accessToken: PATREON_TOKEN,
    campaignId: '15929014',  // Maxchoi campaign, 非敏感可 hardcode
  },
  
  chapters: {
    dir: __dirname + '/manuscript',
    total: 180,
    publicStart: 1,
    publicDate: '2026-06-01',
    aheadCount: 25,
  },
  
  db: __dirname + '/patreon.db',
};
