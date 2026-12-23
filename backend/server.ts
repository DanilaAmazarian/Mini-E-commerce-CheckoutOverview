import { app } from "./app";
const host = process.env.HOST ?? "127.0.0.1";
app.listen(3001, host, () => console.log(`API on http://${host}:3001`));
