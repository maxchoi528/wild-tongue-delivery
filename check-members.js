#!/usr/bin/env node
/**
 * 检查新会员 → 发送入会礼包
 * 
 * 用法: node delivery/check-members.js
 * 建议: cron 每 6 小时执行一次
 */
const db = require('./database');
const chapters = require('./chapters');
const mailer = require('./mailer');
const patreonApi = require('./patreon-api');

async function main() {
  console.log('🔍 检查 Patreon 新会员...\n');
  
  // 获取 Patreon 会员列表
  let members;
  try {
    members = await patreonApi.getMembers();
  } catch (e) {
    console.error(`❌ Patreon API 错误: ${e.message}`);
    process.exit(1);
  }
  
  console.log(`   当前会员数: ${members.length}`);
  
  let newMembers = 0;
  
  for (const m of members) {
    // 检查是否已记录
    const existing = db.getMember(m.id);
    if (existing) continue;
    
    // 新会员！
    console.log(`\n📋 新会员: ${m.fullName || m.email} (${m.tier})`);
    
    // 记录到数据库
    const added = db.addMember({
      patreonId: m.id,
      email: m.email,
      fullName: m.fullName,
      tier: m.tier,
      tierCents: m.tierCents,
    });
    
    if (!added) continue;
    
    // 计算应发章节
    const { batch, nextDaily, publicCount } = chapters.calculateNewMemberChapters();
    console.log(`   当前公开: ch${publicCount}`);
    console.log(`   批量发送: ch${batch[0]} ~ ch${batch[batch.length-1]} (${batch.length}章)`);
    if (nextDaily) console.log(`   每日起: ch${nextDaily}`);
    
    if (batch.length === 0) {
      console.log('   ⚠️ 没有可发的章节');
      continue;
    }
    
    // 准备 TXT 文件
    const prepared = chapters.prepareChapters(batch);
    if (prepared.length === 0) {
      console.log('   ❌ 无法准备章节文件');
      continue;
    }
    
    // 发邮件
    try {
      await mailer.sendChapters(m.email, m.fullName || m.email.split('@')[0], prepared, 'batch');
      
      // 记录发送
      for (const ch of prepared) {
        db.recordDelivery(m.id, ch.num, 'batch');
      }
      
      // 更新会员状态
      const maxChapter = Math.max(...prepared.map(c => c.num));
      db.updateMember(m.id, { last_batch_sent: maxChapter, last_daily_sent: maxChapter });
      
      console.log(`   ✅ 入会礼包已发送`);
      newMembers++;
    } catch (e) {
      console.error(`   ❌ 发送失败: ${e.message}`);
    }
  }
  
  // 清理
  chapters.cleanOutbox();
  db.close();
  
  console.log(`\n📊 新会员处理: ${newMembers} 人`);
}

main().catch(e => {
  console.error('❌ 脚本出错:', e.message);
  process.exit(1);
});
