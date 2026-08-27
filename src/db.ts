import pg from "pg";

const { Pool } = pg;

function databaseUrl(): string {
  const value = process.env.DATABASE_URL?.trim() || process.env.POSTGRES_URL?.trim();
  if (!value) {
    throw new Error("DATABASE_URL 환경 변수가 없습니다. Neon 연결 문자열을 설정하세요.");
  }
  return value;
}

export const pool = new Pool({
  connectionString: databaseUrl(),
  ssl: { rejectUnauthorized: true },
  max: 1,
});

let schemaReady: Promise<void> | null = null;

export function ensureSchema(): Promise<void> {
  if (!schemaReady) {
    schemaReady = (async () => {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS todos (
          id SERIAL PRIMARY KEY,
          text TEXT NOT NULL,
          done BOOLEAN NOT NULL DEFAULT FALSE,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          due_date DATE
        )
      `);
      await pool.query(`
        ALTER TABLE todos
        ADD COLUMN IF NOT EXISTS due_date DATE
      `);
      await pool.query(`
        INSERT INTO todos (text, done)
        SELECT seed.text, seed.done
        FROM (
          VALUES
            ('명세서 읽어 보기', TRUE),
            ('코드 연습하기', FALSE),
            ('저녁 산책하기', FALSE)
        ) AS seed(text, done)
        WHERE NOT EXISTS (SELECT 1 FROM todos)
      `);
    })();
  }
  return schemaReady;
}
