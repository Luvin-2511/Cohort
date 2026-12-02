import express from 'express'
import { createProxyMiddleware } from 'http-proxy-middleware'
import { createProxyServer } from 'httpxy'
import morgan from 'morgan'
import http from 'http'
import { refreshTTL } from './config/redis.js'

const app = express()

app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*')
  res.header(
    'Access-Control-Allow-Methods',
    'GET,POST,PATCH,DELETE,OPTIONS'
  )
  res.header(
    'Access-Control-Allow-Headers',
    'Origin, X-Requested-With, Content-Type, Accept, Authorization'
  )

  if (req.method === 'OPTIONS') {
    return res.sendStatus(204)
  }

  next()
})

app.use(morgan('combined'))

app.get('/api/healthz', (req, res) => {
  res.status(200).json({
    message: 'Sandbox-router working fantasstic !',
    status: 'ok'
  })
})

app.get('/api/readyz', (req, res) => {
  res.status(200).json({
    message: 'Sandbox-router working fantasstic !',
    status: 'ok'
  })
})

const proxies = {}
const agentProxies = {}
const wsProxy = createProxyServer({ changeOrigin: true })
wsProxy.on('error', (err, req, socket) => { socket?.destroy() })

function getProxies(sandboxId) {
  if (!proxies[sandboxId]) {
    const target = `http://sandbox-service-${sandboxId}:80`
    proxies[sandboxId] = createProxyMiddleware({
      target,
      changeOrigin: true,
      on: {
        error: (err, req, res) => {
          console.log('PREVIEW PROXY ERROR:', err.message)
        }
      }
    })
  }
  return proxies[sandboxId]
}

function getAgentProxies(sandboxId) {
  if (!agentProxies[sandboxId]) {
    const target = `http://sandbox-service-${sandboxId}:3000`
    agentProxies[sandboxId] = createProxyMiddleware({
      target,
      changeOrigin: true,
      on: {
        error: (err, req, res) => {
          console.log('AGENT PROXY ERROR:', err.message)
        }
      }
    })
  }
  return agentProxies[sandboxId]
}

app.use(async (req, res, next) => {
  const host = req.headers.host || ''
  const sandboxId = host.split('.')[0]
  if (sandboxId && host.split('.').length > 1) {
    await refreshTTL(sandboxId)
  }
  let proxy
  if (host.split('.')[1] === 'preview') {
    proxy = getProxies(sandboxId)
  } else if (host.split('.')[1] === 'agent') {
    proxy = getAgentProxies(sandboxId)
  }
  if (!proxy) return next()
  return proxy(req, res, next)
})

const server = http.createServer(app)

server.on('upgrade', (req, socket, head) => {
  socket.on('error', () => socket.destroy())
  const host = req.headers.host || ''
  const sandboxId = host.split('.')[0]
  const type = host.split('.')[1]

  console.log(`[ROUTER WS UPGRADE] host=${host} type=${type} sandboxId=${sandboxId} url=${req.url}`)

  if (type === 'agent') {
    wsProxy.ws(req, socket, { target: `http://sandbox-service-${sandboxId}:3000` }, head)
      .catch((err) => { console.log('[ROUTER WS AGENT ERROR]', err.message); socket.destroy() })
  } else if (type === 'preview') {
    wsProxy.ws(req, socket, { target: `http://sandbox-service-${sandboxId}:80` }, head)
      .catch((err) => { console.log('[ROUTER WS PREVIEW ERROR]', err.message); socket.destroy() })
  } else {
    socket.destroy()
  }
})

export default server
