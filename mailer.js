/**
 * 邮件发送 — 通过 Gmail SMTP
 */
const nodemailer = require('nodemailer');
const config = require('./config');

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;
  
  transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: {
      user: config.gmail.user,
      pass: config.gmail.pass,
    },
  });
  
  return transporter;
}

/**
 * 发送章节 TXT 邮件
 * @param {string} to - 收件人邮箱
 * @param {string} name - 会员姓名
 * @param {Array<{num: number, title: string, filePath: string}>} chapters - 章节列表
 * @param {string} type - 'batch' 或 'daily'
 */
async function sendChapters(to, name, chapters, type) {
  const transport = getTransporter();
  
  const isBatch = type === 'batch';
  const subject = isBatch
    ? `🎉 Welcome to Wild Tongue! Your ${chapters.length} early chapters are here`
    : `📖 Wild Tongue — New Chapter: ${chapters[0].title}`;
  
  const intro = isBatch
    ? `Hi ${name},\n\nWelcome to the Wild Tongue Patreon! Here are your ${chapters.length} early chapters.\n\nThese are ahead of the public release on Royal Road. Enjoy!`
    : `Hi ${name},\n\nHere's the next early chapter of Wild Tongue.\n\nThank you for your continued support!`;
  
  const html = `
    <div style="font-family: Georgia, serif; max-width: 600px; margin: 0 auto; padding: 20px; color: #333;">
      <h2 style="color: #2c3e50;">Wild Tongue — ${isBatch ? 'Welcome!' : 'New Chapter'}</h2>
      <p>${intro.replace(/\n/g, '<br>')}</p>
      <hr style="border: 1px solid #eee;">
      <p style="color: #999; font-size: 12px;">
        You're receiving this because you're a patron of Wild Tongue.<br>
        To unsubscribe, reply to this email.
      </p>
    </div>
  `;
  
  const attachments = chapters.map(ch => ({
    filename: `Wild_Tongue_${String(ch.num).padStart(3, '0')}.txt`,
    path: ch.filePath,
  }));
  
  await transport.sendMail({
    from: `"Wild Tongue" <${config.gmail.user}>`,
    to,
    subject,
    text: intro,
    html,
    attachments,
  });
  
  console.log(`  ✅ Email sent to ${to}: ${chapters.length} chapter(s)`);
}

module.exports = { sendChapters };
