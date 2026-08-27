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
