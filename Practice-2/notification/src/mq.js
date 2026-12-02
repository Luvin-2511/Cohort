import amqplib from 'amqplib'

const QUEUE = 'notification_queue'

const connection = await amqplib.connect(process.env.RABBITMQ_URL)

export const channel =await connection.createChannel()

await channel.assertQueue(QUEUE, { durable: true })

export {QUEUE}