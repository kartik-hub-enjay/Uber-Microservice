const app = require('./app');
const http = require('http')

const server = http.createServer(app)

server.listen(3001,()=>{
    console.log('user running on 3001')
})