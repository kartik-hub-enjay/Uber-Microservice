const jwt = require('jsonwebtoken')
const userModel = require('../models/user.model')

module.exports.authMiddleware = async (req, res, next) => {
    try {
        const token = req.cookies?.token

        if (!token) {
            return res.status(401).json({ message: 'unauthorized' })
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET)
        const user = await userModel.findById(decoded.id).select('-password')

        if (!user) {
            return res.status(401).json({ message: 'unauthorized' })
        }

        req.user = user
        next()
    } catch (err) {
        return res.status(401).json({ message: 'invalid or expired token' })
    }
}
