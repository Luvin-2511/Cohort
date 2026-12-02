import { verifyToken } from '../utils.js'

/**
 * @route Middleware
 * @description Check whether user have a valid token or not
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export async function authMiddleware (req, res, next) {
  const { token } = req.cookies
  if(!token) {
    return res.status(404).json({
        message:"Unauthorized User",
        status:"error"
    })
  }
  const decoded = verifyToken(token)
  if(!decoded) {
    return res.status(404).json({
        message:"Unauthorized User",
        status:"error"
    })
  }
  req.user = decoded
  next()
}
