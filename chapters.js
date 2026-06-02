/**
 * 章节管理 — 计算应发章节 + 生成 TXT
 */
const fs = require('fs');
const path = require('path');
const config = require('./config');

const MANUSCRIPT_DIR = config.chapters.dir;
const TOTAL_CHAPTERS = config.chapters.total;
const AHEAD = config.chapters.aheadCount;

/**
 * 计算当前公开章节数
 * 基于 ch001 发布日期
 */
function getPublicChapterCount() {
  const start = new Date(config.chapters.publicDate);
  const now = new Date();
  const days = Math.floor((now - start) / (1000 * 60 * 60 * 24));
  return Math.min(days + 1, TOTAL_CHAPTERS);
}

/**
 * 计算新会员应拿的章节范围
 */
function calculateNewMemberChapters() {
  const publicCount = getPublicChapterCount();
  const batchStart = publicCount + 1;
  const batchEnd = Math.min(publicCount + AHEAD, TOTAL_CHAPTERS);
  
  const batch = [];
  for (let i = batchStart; i <= batchEnd; i++) {
    batch.push(i);
  }
  
  const nextDaily = batchEnd + 1 > TOTAL_CHAPTERS ? null : batchEnd + 1;
  
  return { batch, nextDaily, publicCount };
}

/**
 * 获取会员下一章应该发的章节号
 */
function getNextChapterForMember(lastSent) {
  const next = lastSent + 1;
  if (next > TOTAL_CHAPTERS) return null;
  return next;
}

/**
 * 从 manuscript 读取章节并生成 TXT 文件
 */
function prepareChapter(chapterNum) {
  const padded = String(chapterNum).padStart(3, '0');
  const mdPath = path.join(MANUSCRIPT_DIR, `ch${padded}.md`);
  
  if (!fs.existsSync(mdPath)) {
    console.error('  Skipping ch' + padded + ': file not found');
    return null;
  }
  
  const raw = fs.readFileSync(mdPath, 'utf8');
  const lines = raw.split('\n');
  const title = lines[0].replace(/^[*# ]*/, '').trim();
  const body = lines.slice(2).join('\n').trim();
  
  const outDir = path.join(__dirname, 'outbox');
  fs.mkdirSync(outDir, { recursive: true });
  const txtPath = path.join(outDir, 'Wild_Tongue_' + padded + '.txt');
  fs.writeFileSync(txtPath, title + '\n\n' + body, 'utf8');
  
  return { num: chapterNum, title, filePath: txtPath };
}

/**
 * 批量准备多个章节
 */
function prepareChapters(nums) {
  return nums.map(n => prepareChapter(n)).filter(Boolean);
}

/**
 * 清理已发送的 TXT 文件
 */
function cleanOutbox() {
  const outDir = path.join(__dirname, 'outbox');
  if (fs.existsSync(outDir)) {
    for (const f of fs.readdirSync(outDir)) {
      fs.rmSync(path.join(outDir, f), { force: true });
    }
  }
}

module.exports = {
  getPublicChapterCount,
  calculateNewMemberChapters,
  getNextChapterForMember,
  prepareChapter,
  prepareChapters,
  cleanOutbox,
};
