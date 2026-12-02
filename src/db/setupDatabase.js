import { readFile } from "node:fs/promises";
import database from "./database.js";

const schema = await readFile(
  new URL("./schema.sql", import.meta.url),
  "utf8",
);

try {
  await database.query(schema);
  console.log("Database tables are ready.");
} catch (error) {
  console.error("Database setup failed:", error.message);
  process.exitCode = 1;
} finally {
  await database.close();
}
