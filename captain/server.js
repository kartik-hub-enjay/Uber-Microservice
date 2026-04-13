const app = require('./app')
const http = require('http')

const server = http.createServer(app)

server.listen(3002, () => {
    console.log('captain running on 3002')
})
