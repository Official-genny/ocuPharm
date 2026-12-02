import "dotenv/config";
import pg from "pg";

const { Pool } = pg;
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const database = {
  async connect() {
    if (!process.env.DATABASE_URL) {
      throw new Error("DATABASE_URL is missing from the .env file.");
    }

    return pool.connect();
  },

  async query(sql, values = []) {
    if (!process.env.DATABASE_URL) {
      throw new Error("DATABASE_URL is missing from the .env file.");
    }

    return pool.query(sql, values);
  },

  async close() {
    await pool.end();
  },
};

export default database;
