const express = require('express')
const morgan = require('morgan')
const userRoutes = require('./routes/user.routes')
const dotenv = require('dotenv')
const cookieParser = require('cookie-parser')
const connect = require('./db/db')

const app = express()

dotenv.config()
connect()
app.use(cookieParser())
app.use(express.json())
app.use(express.urlencoded({extended:true}))


app.use('/',userRoutes)


module.exports = app