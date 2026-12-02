import Redis from 'ioredis'

const redis = new Redis(process.env.REDIS_URI)

redis.on("connect",()=>{
    console.log(`Redis connected successfully !`);
})

redis.on("error", (err) => {
  console.log(`Redis error: ${err.message}`)
  if (err.errors) {
    err.errors.forEach((e, i) => console.log(`  [${i}]`, e.code, e.address, e.port))
  }
})

export async function refreshTTL(sandboxId){
    await redis.expire(`sandbox:${sandboxId}`,120)
}