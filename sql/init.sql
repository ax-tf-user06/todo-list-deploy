-- 할 일 목록 테이블
-- 2단계(Docker PostgreSQL)와 3단계(Neon)에서 같은 파일을 사용합니다.

CREATE TABLE IF NOT EXISTS todos (
  id SERIAL PRIMARY KEY,
  text TEXT NOT NULL,
  done BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 처음 한 번만 예시 3개를 넣습니다.
INSERT INTO todos (text, done)
SELECT seed.text, seed.done
FROM (
  VALUES
    ('명세서 읽어 보기', TRUE),
    ('코드 연습하기', FALSE),
    ('저녁 산책하기', FALSE)
) AS seed(text, done)
WHERE NOT EXISTS (SELECT 1 FROM todos);
