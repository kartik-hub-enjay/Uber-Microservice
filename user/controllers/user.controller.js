const bcrypt = require('bcrypt')
const userModel = require('../models/user.model');

module.exports.register = async (req,res)=>{
    try{
        const {name,email,password}= req.body;

        if(!name || !email || !password){
            return res.status(400).json({message:'name, email and password are required'})
        }

        const user = await userModel.findOne({email});

        if(user){
            return res.status(400).json({message:"user already registered"})
        }

        const hash = await bcrypt.hash(password,10)
        const newUser = new userModel({name,email,password:hash})
        await newUser.save()

        const token = newUser.generateAuthToken()
        res.cookie('token',token,{ httpOnly: true });

        res.send({message:'user registred successfully'})
    }catch(err){
        return res.status(500).json({message:err.message})
    }
}

module.exports.login = async (req, res) => {
    try {
        const { email, password } = req.body

        if (!email || !password) {
            return res.status(400).json({ message: 'email and password are required' })
        }

        const user = await userModel.findOne({ email })
        if (!user) {
            return res.status(401).json({ message: 'invalid credentials' })
        }

        const isMatch = await user.comparePassword(password)
        if (!isMatch) {
            return res.status(401).json({ message: 'invalid credentials' })
        }

        const token = user.generateAuthToken()
        res.cookie('token', token, { httpOnly: true })

        return res.status(200).json({ message: 'login successful' , token })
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
        return res.status(200).json({ user: req.user })
    } catch (err) {
        return res.status(500).json({ message: err.message })
    }
}