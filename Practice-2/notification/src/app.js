import express from 'express'
import morgan from 'morgan'
import { sendMail } from './email.js'
import { channel } from './mq.js'

const app = express()
app.use(morgan('dev'))

app.get('/_status/healthz', (req, res) => {
  res.status(200).json({
    message: 'Notification service working fine',
    status: 'ok'
  })
})

channel.consume('notification_queue', async msg => {
  if (msg != null) {
    const msgContent = msg.content.toString()
    console.log('Recieved message from queue')

    try {
      const { userId, email, timestamp } = JSON.parse(msgContent)
      const subject = 'New Login notification'
      const text = `Hi,\n\nWe noticed a new login to your account on ${timestamp}. If this was you, you can safely ignore this email. If you did not log in, please secure your account immediately.\n\nBest regards,\nYour Security Team`
      const html = `<p>Hi,</p><p>We noticed a new login to your account on ${timestamp}. If this was you, you can safely ignore this email. If you did not log in, please secure your account immediately.</p><p>Best regards,<br/>Your Security Team</p>`
      await sendMail(email, subject, html, text)
      channel.ack(msg)
    } catch (err) {
      console.log(`Error processing message :${err}`)
    }
  } else {
    console.log(`Recieved null message`)
  }
})

export default app
