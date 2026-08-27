# 할 일 목록 (3단계 배포용)

인터넷에서 열리는 할 일 목록 앱입니다. 화면 기능은 1·2단계와 같고, **저장 위치와 실행 방식**만 다릅니다.

연습 노트 저장소(`vibe_coding`)와 따로 둔 이유는, Vercel이 보통 **저장소 하나 = 사이트 하나**로 배포하기 때문입니다.

## 할 수 있는 것

- 할 일 추가 / 수정 / 완료 / 삭제
- **마감일 (선택)** 을 넣고, 목록에서 보기
- 마감일이 지났고 아직 끝나지 않은 할 일은 `지남`으로 표시
- 마감일을 비워 둔 할 일도 그대로 추가되고 목록에 보임

마감일은 한국 날짜 기준입니다. 이미 있던 할 일은 마감일이 없는 상태로 남아 있습니다.

## 1단계·2단계와 무엇이 다른가

| | 1단계 (메모리) | 2단계 (Docker DB) | 이 저장소 (배포) |
|---|---|---|---|
| 폴더 | `02-todo-list/step1-memory` | `02-todo-list/step2-docker-db` | 데스크톱의 `todo-list-deploy` |
| 저장소 | 연습용 `vibe_coding` 안에 있음 | 연습용 `vibe_coding` 안에 있음 | **이 저장소만** 사이트에 연결 |
| 화면 | 추가 / 수정 / 완료 / 삭제 | 같음 | 같음 + 마감일 |
| API | `/api/todos` | 같음 | 같음. 응답에 `dueDate` 포함 |
| 할 일 저장 | 서버 프로그램 메모리 | 내 PC의 Docker PostgreSQL | **Neon** (클라우드 PostgreSQL) |
| 서버 | 내 PC에서 Express를 계속 켜 둠 (`localhost:3000`) | 같음 + Docker DB | Express를 **Vercel 함수**로 실행. PC에서 서버를 켜 두지 않음 |
| 데이터베이스 | 없음 | Docker + Adminer | Neon. Docker·Adminer는 쓰지 않음 |
| 주소 | `http://localhost:5173` | 같음 | GitHub에 올리면 Vercel이 배포한 HTTPS 주소 |

2단계 연습 코드와 Docker 설정은 **그대로 둡니다.** 이 저장소는 그 화면을 복사한 뒤, 인터넷 배포에 맞게 서버만 바꾼 것입니다.

Neon 테이블에는 `due_date` 칸만 추가하며, 이미 있는 할 일은 지우지 않습니다.

테이블을 만드는 SQL은 `sql/init.sql` 입니다. 이미 있는 데이터베이스에는 같은 파일의 `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` 만 적용합니다.

## 이 저장소에 없는 것

- `.env` (실제 접속 문자열)
- Docker Compose, Adminer
- 1·2단계 연습 폴더

`.env.example` 에는 `USER`, `PASSWORD` 같은 **자리 표시**만 있습니다. Neon에서 받은 진짜 연결 문자열은 Vercel 환경 변수나 로컬 `.env`에만 넣습니다.

## 로컬에서 볼 때

1. Neon에서 데이터베이스를 만들고 `sql/init.sql` 을 실행합니다.
2. `.env.example` 을 복사해 `.env` 를 만들고 `DATABASE_URL` 을 넣습니다.
3. `npm install` 과 `npm install --prefix frontend` 를 한 뒤 `npm run dev` (`vercel dev`) 로 화면과 API를 같이 켭니다.
