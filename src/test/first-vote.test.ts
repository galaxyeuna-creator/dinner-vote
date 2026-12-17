import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

import { PGlite } from "@electric-sql/pglite";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

// 실제 Supabase 프로젝트에 투표를 제출하지 않고, 격리된 PGlite 인스턴스에서
// 마이그레이션 SQL(cast_vote/my_vote/제약 조건)의 동작을 검증합니다.

const __dirname = dirname(fileURLToPath(import.meta.url));
const migrationPath = resolve(__dirname, "../../drizzle/migrations/0000_create_votes_schema.sql");
const migrationSql = readFileSync(migrationPath, "utf-8");

let db: PGlite;

beforeEach(async () => {
  db = new PGlite();
  // Supabase 전용 역할(anon/authenticated)은 PGlite에 존재하지 않으므로 테스트용으로 생성합니다.
  // 마이그레이션의 grant 문이 참조하는 이름만 맞으면 되므로 실제 권한 체계는 중요하지 않습니다.
  await db.exec("create role anon; create role authenticated;");
  await db.exec(migrationSql);
});

afterEach(async () => {
  await db.close();
});

describe("cast_vote / my_vote (격리된 PGlite)", () => {
  it("처음 투표하면 true를 반환하고 votes에 한 행이 생긴다", async () => {
    const result = await db.query<{ cast_vote: boolean }>("select cast_vote($1, $2) as cast_vote", [
      "voter-a",
      "r1",
    ]);
    expect(result.rows[0]?.cast_vote).toBe(true);

    const rows = await db.query("select voter_id, choice_id from votes");
    expect(rows.rows).toHaveLength(1);
  });

  it("같은 기기가 다시 투표하면 false를 반환하고 기존 선택이 유지된다 (ON CONFLICT DO NOTHING)", async () => {
    await db.query("select cast_vote($1, $2)", ["voter-a", "r1"]);
    const second = await db.query<{ cast_vote: boolean }>("select cast_vote($1, $2) as cast_vote", [
      "voter-a",
      "r2",
    ]);
    expect(second.rows[0]?.cast_vote).toBe(false);

    const rows = await db.query<{ choice_id: string }>(
      "select choice_id from votes where voter_id = $1",
      ["voter-a"],
    );
    expect(rows.rows).toHaveLength(1);
    expect(rows.rows[0]?.choice_id).toBe("r1");
  });

  it("my_vote는 기기의 기존 선택을 반환하고, 투표 전에는 빈 결과를 반환한다", async () => {
    const before = await db.query("select * from my_vote($1)", ["voter-b"]);
    expect(before.rows).toHaveLength(0);

    await db.query("select cast_vote($1, $2)", ["voter-b", "r3"]);

    const after = await db.query<{ choice_id: string }>("select * from my_vote($1)", ["voter-b"]);
    expect(after.rows[0]?.choice_id).toBe("r3");
  });

  it("유효하지 않은 choice_id는 예외를 발생시킨다", async () => {
    await expect(db.query("select cast_vote($1, $2)", ["voter-c", "invalid"])).rejects.toThrow();
  });

  it("vote_counts 뷰는 후보별 집계를 반환한다", async () => {
    await db.query("select cast_vote($1, $2)", ["voter-1", "r1"]);
    await db.query("select cast_vote($1, $2)", ["voter-2", "r1"]);
    await db.query("select cast_vote($1, $2)", ["voter-3", "r2"]);

    const counts = await db.query<{ choice_id: string; count: number }>(
      "select choice_id, count from vote_counts order by choice_id",
    );
    expect(counts.rows).toEqual([
      { choice_id: "r1", count: 2 },
      { choice_id: "r2", count: 1 },
    ]);
  });
});
