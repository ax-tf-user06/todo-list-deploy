import cors from "cors";
import express, { type NextFunction, type Request, type Response } from "express";
import { ensureSchema, pool } from "./db.js";

type Todo = {
  id: number;
  text: string;
  done: boolean;
};

type TodoRow = {
  id: number;
  text: string;
  done: boolean;
};

const app = express();
const TEXT_MAX_LENGTH = 200;

app.use((req, _res, next) => {
  const forwarded = req.headers["x-forwarded-uri"];
  if (typeof forwarded === "string" && forwarded.startsWith("/api/")) {
    req.url = forwarded;
  }
  next();
});

app.use(cors({ origin: true }));
app.use(express.json({ limit: "16kb" }));

function toTodo(row: TodoRow): Todo {
  return {
    id: Number(row.id),
    text: row.text,
    done: Boolean(row.done),
  };
}

function parseTodoId(value: string): number | null {
  if (!/^\d+$/.test(value)) {
    return null;
  }
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    return null;
  }
  return id;
}

function parseTodoText(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const text = value.trim();
  if (!text || text.length > TEXT_MAX_LENGTH) {
    return null;
  }
  return text;
}

function asyncRoute(
  handler: (req: Request, res: Response, next: NextFunction) => Promise<void>,
) {
  return (req: Request, res: Response, next: NextFunction) => {
    ensureSchema()
      .then(() => handler(req, res, next))
      .catch(next);
  };
}

function mountTodoRoutes(basePath: string) {
  app.get(
    basePath,
    asyncRoute(async (_req, res) => {
      const result = await pool.query<TodoRow>(
        "SELECT id, text, done FROM todos ORDER BY created_at ASC, id ASC",
      );
      res.json(result.rows.map(toTodo));
    }),
  );

  app.post(
    basePath,
    asyncRoute(async (req, res) => {
      const text = parseTodoText(req.body?.text);
      if (typeof req.body?.text === "string" && req.body.text.trim().length > TEXT_MAX_LENGTH) {
        res.status(400).json({ message: `할 일은 ${TEXT_MAX_LENGTH}자 이하여야 합니다.` });
        return;
      }
      if (!text) {
        res.status(400).json({ message: "할 일을 입력해 주세요." });
        return;
      }

      const result = await pool.query<TodoRow>(
        "INSERT INTO todos (text, done) VALUES ($1, $2) RETURNING id, text, done",
        [text, false],
      );
      res.status(201).json(toTodo(result.rows[0]));
    }),
  );

  app.patch(
    `${basePath}/:id`,
    asyncRoute(async (req, res) => {
      const id = parseTodoId(req.params.id);
      if (id === null) {
        res.status(400).json({ message: "잘못된 번호입니다." });
        return;
      }

      const updates: string[] = [];
      const values: Array<string | boolean | number> = [];

      if (req.body?.text !== undefined) {
        if (typeof req.body.text === "string" && req.body.text.trim().length > TEXT_MAX_LENGTH) {
          res.status(400).json({ message: `할 일은 ${TEXT_MAX_LENGTH}자 이하여야 합니다.` });
          return;
        }
        const text = parseTodoText(req.body.text);
        if (!text) {
          res.status(400).json({ message: "할 일을 입력해 주세요." });
          return;
        }
        values.push(text);
        updates.push(`text = $${values.length}`);
      }

      if (req.body?.done !== undefined) {
        if (typeof req.body.done !== "boolean") {
          res.status(400).json({ message: "완료 여부가 올바르지 않습니다." });
          return;
        }
        values.push(req.body.done);
        updates.push(`done = $${values.length}`);
      }

      if (updates.length === 0) {
        const current = await pool.query<TodoRow>(
          "SELECT id, text, done FROM todos WHERE id = $1",
          [id],
        );
        if (current.rowCount === 0) {
          res.status(404).json({ message: "할 일을 찾을 수 없습니다." });
          return;
        }
        res.json(toTodo(current.rows[0]));
        return;
      }

      values.push(id);
      const result = await pool.query<TodoRow>(
        `UPDATE todos SET ${updates.join(", ")} WHERE id = $${values.length} RETURNING id, text, done`,
        values,
      );

      if (result.rowCount === 0) {
        res.status(404).json({ message: "할 일을 찾을 수 없습니다." });
        return;
      }

      res.json(toTodo(result.rows[0]));
    }),
  );

  app.delete(
    `${basePath}/:id`,
    asyncRoute(async (req, res) => {
      const id = parseTodoId(req.params.id);
      if (id === null) {
        res.status(400).json({ message: "잘못된 번호입니다." });
        return;
      }

      const result = await pool.query("DELETE FROM todos WHERE id = $1", [id]);

      if (result.rowCount === 0) {
        res.status(404).json({ message: "할 일을 찾을 수 없습니다." });
        return;
      }

      res.status(204).end();
    }),
  );
}

mountTodoRoutes("/api/todos");
mountTodoRoutes("/todos");

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err);
  res.status(500).json({ message: "요청을 처리하지 못했습니다." });
});

export default app;
