import app from './src/app.js'
import { connectToDb } from './src/config/db.js'

const port = 3000
connectToDb()

app.listen(port, () => {
  console.log(`Server listening at Port :${port}`)
})
