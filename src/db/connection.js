import mongoose from "mongoose";
const connectDb = async () => {
    try {
        
        await mongoose.connect(process.env.MONGO_URI);
        console.log(" database connected✅");
    } catch (err) {
        console.error("database connection failed ❌", err);
        process.exit(1);
    }
};
export { connectDb };
