import httpServer from "./src/app.js";

const port = 3000
httpServer.listen(port, '0.0.0.0', () => {
    console.log(`Server listening at Port : ${port}`)
})