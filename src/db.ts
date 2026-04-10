import pg from "pg";

const pool = new pg.Pool({
  host: "localhost",
  port: 5433,
  user: "jurisbot",
  password: "jurisbot",
  database: "jurisbot",
});

export async function setupDatabase(): Promise<void> {
  await pool.query("CREATE EXTENSION IF NOT EXISTS vector");
  await pool.query(`
    CREATE TABLE IF NOT EXISTS chunks (
      id SERIAL PRIMARY KEY,
      text TEXT NOT NULL,
      source TEXT NOT NULL,
      article TEXT NOT NULL,
      embedding vector(3072)
    )
  `);
}

export async function insertChunk(
  text: string,
  source: string,
  article: string,
  embedding: number[],
): Promise<void> {
  await pool.query(
    "INSERT INTO chunks (text, source, article, embedding) VALUES ($1, $2, $3, $4)",
    [text, source, article, JSON.stringify(embedding)],
  );
}

export async function searchSimilar(
  embedding: number[],
  limit: number = 5,
): Promise<{ text: string; source: string; article: string; score: number }[]> {
  const result = await pool.query(
    `SELECT text, source, article, 
     1 - (embedding <=> $1::vector) as score
     FROM chunks 
     ORDER BY embedding <=> $1::vector 
     LIMIT $2`,
    [JSON.stringify(embedding), limit],
  );
  return result.rows;
}

export async function clearChunks(): Promise<void> {
  await pool.query("TRUNCATE chunks");
}

export async function disconnect(): Promise<void> {
  await pool.end();
}
