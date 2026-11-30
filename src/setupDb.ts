import { openDb } from "./db.js";
import { seed } from "./seed.js";

const db = openDb("data.db"); // creates the file and the tables
seed(db);                     // adds the sample cases

console.log(db.prepare("SELECT clinic_id, COUNT(*) AS total FROM cases GROUP BY clinic_id").all());
db.close();