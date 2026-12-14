import dotenv from "dotenv";

dotenv.config({
    path: "./.env",
});

const { default: app } = await import("./app.js");
const { connectDb } = await import("./db/connection.js");
console.log("backend")
const port = process.env.PORT || 8000;
connectDb().then(() => {
    app.listen(port, () => {
        console.log("server is listening on : http://localhost:" + port);
    });
});
