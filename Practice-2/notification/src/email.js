import nodemailer from 'nodemailer'

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    type: 'oauth2',
    clientId: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    user: process.env.GOOGLE_USER,
    refreshToken: process.env.GOOGLE_REFRESH_TOKEN
  }
})

transporter.verify((error, success) => {
  if (error) {
    console.log(`Error occured while starting transporter : ${error}`)
  } else {
    console.log(`Transporter started successfully : ${success}`)
  }
})

export async function sendMail (to, subject, html, body) {
  try {
    const mail = await transporter.sendMail({
      from: process.env.GOOGLE_USER,
      to,
      subject,
      html,
      body
    })
    console.log('Message sent: %s', mail.messageId)
  } catch (err) {
    console.error('Error sending email:', error)
  }
}
