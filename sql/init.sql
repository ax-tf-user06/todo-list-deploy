-- 할 일 목록 테이블
-- 이미 있는 데이터베이스에는 열만 추가합니다. 테이블을 지우지 않습니다.

CREATE TABLE IF NOT EXISTS todos (
  id SERIAL PRIMARY KEY,
  text TEXT NOT NULL,
  done BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  due_date DATE
);

ALTER TABLE todos
ADD COLUMN IF NOT EXISTS due_date DATE;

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
