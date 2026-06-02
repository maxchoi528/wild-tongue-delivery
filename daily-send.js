#!/usr/bin/env node
/**
 * 每日发送一章给所有活跃会员
 * 
 * 用法: node delivery/daily-send.js
 * 建议: cron 每天 10:00
 */
const db = require('./database');
const chapters = require('./chapters');
const mailer = require('./mailer');

async function main() {
  console.log('📖 每日章节发送\n');
  
  const members = db.getActiveMembers();
  console.log(`   活跃会员: ${members.length} 人\n`);
  
  let sent = 0;
  
  for (const member of members) {
    const nextCh = chapters.getNextChapterForMember(member.last_daily_sent);
    
    if (!nextCh) {
      console.log(`   ${member.email}: 已无更多章节`);
      continue;
    }
    
    // 检查是否已发送过这一章
    if (db.wasChapterSent(member.patreon_id, nextCh)) {
      console.log(`   ${member.email}: ch${nextCh} 已发送，跳过`);
      continue;
    }
    
    // 准备 TXT
    const prepared = chapters.prepareChapter(nextCh);
    if (!prepared) continue;
    
    // 发邮件
    try {
      await mailer.sendChapters(
        member.email,
        member.full_name || member.email.split('@')[0],
        [prepared],
        'daily'
      );
      
      db.recordDelivery(member.patreon_id, nextCh, 'daily');
      db.updateMember(member.patreon_id, { last_daily_sent: nextCh });
      
      console.log(`   ✅ ${member.email}: ch${nextCh} 已发送`);
      sent++;
    } catch (e) {
      console.error(`   ❌ ${member.email}: 发送失败 - ${e.message}`);
    }
  }
  
  // 清理
  chapters.cleanOutbox();
  db.close();
  
  console.log(`\n📊 今日发送: ${sent} 章`);
}

main().catch(e => {
  console.error('❌ 脚本出错:', e.message);
  process.exit(1);
});
