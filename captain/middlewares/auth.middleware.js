const jwt = require('jsonwebtoken')
const captainModel = require('../models/captain.model')

module.exports.authMiddleware = async (req, res, next) => {
    try {
        const token = req.cookies?.token

        if (!token) {
            return res.status(401).json({ message: 'unauthorized' })
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET)
        const captain = await captainModel.findById(decoded.id).select('-password')

        if (!captain) {
            return res.status(401).json({ message: 'unauthorized' })
        }

        req.captain = captain
        next()
    } catch (err) {
        return res.status(401).json({ message: 'invalid or expired token' })
    }
}
