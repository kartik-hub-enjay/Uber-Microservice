const express = require('express')
const morgan = require('morgan')
const userRoutes = require('./routes/user.routes')
const dotenv = require('dotenv')
const cookieParser = require('cookie-parser')
const connect = require('./db/db')
const rabbitMq = require('./service/rabbit')



const app = express()

dotenv.config()
connect()
app.use(cookieParser())
app.use(express.json())
app.use(express.urlencoded({extended:true}))
rabbitMq.connect()

rabbitMq.subscribeToQueue('ride-accepted', (message) => {
	console.log('user-service received ride-accepted event:', message)
}).catch((error) => {
	console.error('user-service consumer setup failed:', error.message)
})


app.use('/',userRoutes)


module.exports = app