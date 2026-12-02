import Redis from 'ioredis'
import { deletePod } from '../kubernetes/pod.js'
import { deleteService } from '../kubernetes/service.js'

export const redis = new Redis(process.env.REDIS_URI)
export const subscriber = new Redis(process.env.REDIS_URI)

export async function createSandboxKey (sandboxId) {
  await redis.set(
    `sandbox:${sandboxId}`,
    JSON.stringify({
      status: 'active'
    }),
    'EX',
    120
  )
}

subscriber.config('SET','notify-keyspace-events','Ex')
subscriber.subscribe('__keyevent@0__:expired')

subscriber.on('message',async (channel,key)=>{
    console.log(`Key expired :${key}`);  
    const sandboxId = key.split(":")[1]

    await Promise.all([
      deletePod(sandboxId),
      deleteService(sandboxId)
    ])
})

