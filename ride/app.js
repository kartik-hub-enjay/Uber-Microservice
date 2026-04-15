const express = require('express')
const morgan = require('morgan')
const userRoutes = require('./routes/ride.routes')
const dotenv = require('dotenv')
const cookieParser = require('cookie-parser')
const connect = require('./db/db')
const rabbitMq = require('./service/rabbit')



const app = express()
rabbitMq.connect();
dotenv.config()
connect()
app.use(cookieParser())
app.use(express.json())
app.use(express.urlencoded({extended:true}))


app.use('/',userRoutes)


module.exports = app