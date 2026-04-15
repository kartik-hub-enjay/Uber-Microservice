const express = require('express')
const morgan = require('morgan')
const captainRoutes = require('./routes/captain.routes')
const dotenv = require('dotenv')
const cookieParser = require('cookie-parser')
const connect = require('./db/db')
const rabbitMq = require('./service/rabbit')

const app = express()

dotenv.config()
connect()
app.use(cookieParser())
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

rabbitMq.connect()


app.use('/', captainRoutes)

module.exports = app
