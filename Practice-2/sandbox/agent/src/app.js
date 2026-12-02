import express from 'express'
import cors from 'cors'
import morgan from 'morgan'
import fs from 'fs'
import path from 'path'
import { Server } from 'socket.io'
import http from 'http'
import pty from 'node-pty'
import os from 'os'

const WORKDIR = '/workspace'

const app = express()
app.use(cors({ methods: ["GET","POST","PATCH","DELETE"], origin: "*" }))
const httpServer = http.createServer(app)
app.use(express.json())
app.use(express.urlencoded({ extended: true }))
app.use(morgan('dev'))

const io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PATCH', 'DELETE']
  },
  transports: ['polling', 'websocket'],
  allowUpgrades: true,
  pingTimeout: 60000,
  pingInterval: 25000,
})

app.get('/', (req, res) => {
  res.status(200).json({
    message: 'Sandbox Agent working fantasstic !',
    status: 'ok'
  })
})

const shell = process.env.SHELL || '/bin/bash'
const args = []

const cwd = fs.existsSync(WORKDIR) ? WORKDIR : process.cwd()

const ptyProcess = pty.spawn(shell, args, {
  name: 'xterm-256color',
  cols: 80,
  rows: 30,
  cwd: cwd,
  env: process.env
})

ptyProcess.onData((data) => {
  io.emit('terminal-output', data)
})

ptyProcess.onExit(({ exitCode, signal }) => {
  console.log(`PTY process exited with code: ${exitCode}, signal: ${signal}`)
})

io.on('connection', (socket) => {
  console.log('Client connected: ' + socket.id)

  // Trigger initial prompt
  ptyProcess.write('\r')

  socket.on('terminal-input', (data) => {
    ptyProcess.write(data)
  })

  // Sync PTY size when xterm window resizes
  socket.on('terminal-resize', ({ cols, rows }) => {
    try { ptyProcess.resize(cols, rows) } catch (_) {}
  })

  socket.on('disconnect', () => {
    console.log('Client disconnected: ' + socket.id)
  })
})

//List files
app.get('/list-files', async (req, res) => {
  const listFile = async (dir, baseDir) => {
    const entries = await fs.promises.readdir(dir, { withFileTypes: true })
    const files = []
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name)
      const relativePath = path.relative(baseDir, fullPath)

      if (
        entry.isDirectory() &&
        ['node_modules', '.git', 'dist'].includes(entry.name)
      ) {
        continue
      }
      if (entry.isDirectory()) {
        files.push(...(await listFile(fullPath, baseDir)))
      } else {
        files.push(relativePath)
      }
    }
    return files
  }

  try {
    const files = await listFile(WORKDIR, WORKDIR)
    return res.status(200).json({
      message: 'All files fetched successfully !',
      files
    })
  } catch (err) {
    return res.status(500).json({
      message: 'files cant be fetched successfully !',
      status: 'error'
    })
  }
})

//Read files
app.get('/read-files', async (req, res) => {
  const files = req.query.files
  if (!files) {
    return res.status(404).json({
      message: 'No files found in the directory !',
      status: 'error'
    })
  }

  const fileList = files.split(',')
  const result = await Promise.all(
    fileList.map(async file => {
      const filePath = path.join(WORKDIR, file)
      try {
        const content = await fs.promises.readFile(filePath, 'utf-8')
        return {
          [path.relative(WORKDIR, filePath)]: content
        }
      } catch (err) {
        return {
          [path.relative(WORKDIR, filePath)]: `Error reading file ${file} :${err.message}`
        }
      }
    })
  )

  return res.status(200).json({
    message: 'Files read successfully!',
    files: result
  })
})

//Update files
app.patch('/update-files', async (req, res) => {
  const updates = req.body.updates

  if (!updates || !Array.isArray(updates)) {
    return res.status(400).json({
      message: 'Invalid request body !',
      status: 'error'
    })
  }

  const result = await Promise.all(
    updates.map(async update => {
      const { file, content } = update
      const filePath = path.join(WORKDIR, file)
      try {
        await fs.promises.mkdir(path.dirname(filePath), { recursive: true })
        await fs.promises.writeFile(filePath, content, 'utf-8')
        return {
          [filePath]: `File Content Updated !`
        }
      } catch (err) {
        return { [filePath]: `Error occured :${err.message}` }
      }
    })
  )

  return res.status(200).json({
    message: 'Files updated successfully!',
    files: result
  })
})

// Create files
app.post('/create-files', async (req, res) => {
  const files = req.body.files
  if (!files || !Array.isArray(files)) {
    return res.status(400).json({
      message: 'Invalid request body !',
      status: 'error'
    })
  }

  const result = await Promise.all(
    files.map(async fileObj => {
      const { file, content } = fileObj
      const filePath = path.join(WORKDIR, file)
      try {
        await fs.promises.mkdir(path.dirname(filePath), { recursive: true })
        await fs.promises.writeFile(filePath, content, 'utf-8')
        return {
          [file]: `File-${file} created Successfully !`
        }
      } catch (err) {
        return {
          [file]: `Error while creating ${file}`
        }
      }
    })
  )
  return res.status(200).json({
    message: 'Files created Successfully !',
    result
  })
})

export default httpServer
