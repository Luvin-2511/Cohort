import { Router } from 'express'
import { v4 as uuid } from 'uuid'
import { createPod } from '../kubernetes/pod.js'
import { createService } from '../kubernetes/service.js'
import { createSandboxKey } from '../config/redis.js'
import { authMiddleware } from '../middlewares/auth.middleware.js'
import projectModel from '../models/project.model.js'

const sandboxRouter = Router()

sandboxRouter.post('/project', authMiddleware, async (req, res) => {
  const { title } = req.body
  const user = req.user
  const project = await projectModel.create({
    user: user.id,
    title
  })
  return res.status(201).json({
    message: 'Project created successfully !',
    project
  })
})

sandboxRouter.post('/start', authMiddleware, async (req, res) => {
  const { projectId } = req.body
  const user = req.user
  const project = await projectModel.findOne({
    _id: projectId,
    user: user.id
  })

  if(!project) {
    return res.status(400).json({
        message:"No project Id found",
        status:"error"
    })
  }
  const sandboxId = uuid()

  await Promise.all([
    createPod(sandboxId),
    createService(sandboxId),
    createSandboxKey(sandboxId)
  ])

  return res.status(200).json({
    message: 'Sandbox created a pod!',
    previewURL: `http://${sandboxId}.preview.localhost`,
    sandboxId: sandboxId
  })
})

sandboxRouter.get('/projects', authMiddleware, async (req, res) => {
    const projects = await projectModel.find({
        user:req.user.id
    })
    return res.status(200).json({
        message:"All projects retrieved",
        projects
    })
})

export default sandboxRouter
