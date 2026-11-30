import { readdirSync, readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

const migrationsDir = new URL("../migrations/", import.meta.url);

export function openDb(path: string) {
  const db = new DatabaseSync(path);
  migrate(db);
  return db;
}

function migrate(db: DatabaseSync) {
  // a notebook of which migration files have already run
  db.exec("CREATE TABLE IF NOT EXISTS migrations (name TEXT PRIMARY KEY)");

  const files = readdirSync(migrationsDir)
    .filter((file) => file.endsWith(".sql"))
    .sort();

  for (const file of files) {
    const done = db.prepare("SELECT 1 FROM migrations WHERE name = ?").get(file);
    if (done) continue;

    // transaction: either both steps happen, or neither does
    db.exec("BEGIN");
    try {
      db.exec(readFileSync(new URL(file, migrationsDir), "utf8"));
      db.prepare("INSERT INTO migrations (name) VALUES (?)").run(file);
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }
}