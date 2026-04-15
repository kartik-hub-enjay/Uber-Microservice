const bcrypt = require('bcrypt')
const captainModel = require('../models/captain.model')

module.exports.register = async (req, res) => {
    try {
        const { name, email, password, isAvailable } = req.body

        if (!name || !email || !password) {
            return res.status(400).json({ message: 'name, email and password are required' })
        }

        const captain = await captainModel.findOne({ email })

        if (captain) {
            return res.status(400).json({ message: 'captain already registered' })
        }

        const hash = await bcrypt.hash(password, 10)
        const newCaptain = new captainModel({
            name,
            email,
            password: hash,
            isAvailable: typeof isAvailable === 'boolean' ? isAvailable : true
        })
        await newCaptain.save()

        const token = newCaptain.generateAuthToken()
        res.cookie('token', token, { httpOnly: true })

        return res.status(201).json({ message: 'captain registered successfully' })
    } catch (err) {
        return res.status(500).json({ message: err.message })
    }
}

module.exports.login = async (req, res) => {
    try {
        const { email, password } = req.body

        if (!email || !password) {
            return res.status(400).json({ message: 'email and password are required' })
        }

        const captain = await captainModel.findOne({ email })
        if (!captain) {
            return res.status(401).json({ message: 'invalid credentials' })
        }

        const isMatch = await captain.comparePassword(password)
        if (!isMatch) {
            return res.status(401).json({ message: 'invalid credentials' })
        }

        const token = captain.generateAuthToken()
        res.cookie('token', token, { httpOnly: true })

        return res.status(200).json({ message: 'login successful', token })
    } catch (err) {
        return res.status(500).json({ message: err.message })
    }
}

module.exports.logout = async (req, res) => {
    try {
        res.clearCookie('token')
        return res.status(200).json({ message: 'logout successful' })
    } catch (err) {
        return res.status(500).json({ message: err.message })
    }
}

module.exports.getProfile = async (req, res) => {
    try {
        return res.status(200).json({ captain: req.captain })
    } catch (err) {
        return res.status(500).json({ message: err.message })
    }
}

module.exports.toggleAvailability = async (req,res)=>{
    try{
        const captain = await captainModel.findById(req.captain._id)

        if (!captain) {
            return res.status(404).json({ message: 'captain not found' })
        }

        captain.isAvailable = !captain.isAvailable
        await captain.save()

        return res.status(200).json(captain)
    }catch(err){
        return res.status(500).json({message:err.message})
    }
}