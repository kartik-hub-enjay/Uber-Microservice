const mongoose = require('mongoose')
const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken')

const captainSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true
    },
    email: {
        type: String,
        unique: true
    },
    password: {
        type: String,
        required: true
    },
    isAvailable: {
        type: Boolean,
        default: true
    }
})

captainSchema.methods.comparePassword = async function comparePassword(password) {
    return bcrypt.compare(password, this.password)
}

captainSchema.methods.generateAuthToken = function generateAuthToken() {
    return jwt.sign({ id: this._id }, process.env.JWT_SECRET)
}

module.exports = mongoose.model('captain', captainSchema)
