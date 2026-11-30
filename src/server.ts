import { createApp } from "./app.js";
import { openDb } from "./db.js";

const port = Number(process.env.PORT ?? 3000);
const db = openDb("data.db");

createApp(db).listen(port, () => {
  console.log(`API listening on http://localhost:${port}`);
});