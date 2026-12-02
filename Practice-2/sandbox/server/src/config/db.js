import mongoose from 'mongoose'

export async function connectToDb() {
    try {
        await mongoose.connect(process.env.SANDBOX_MONGO_URI)
        console.log(`Server connected to mongoDb`);
    }catch(err){
        console.log(`Server failed to connect to mongoDb`);
        process.exit(1)
    }
}