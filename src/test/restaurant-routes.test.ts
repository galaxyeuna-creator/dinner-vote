import { describe, expect, it } from "vitest";

import { ORIGIN, RESTAURANTS } from "@/lib/restaurants";
import { ROUTES } from "@/lib/routes";

describe("restaurants / routes 데이터 정합성", () => {
  it("모든 후보에 대해 경로 데이터가 존재한다", () => {
    for (const restaurant of RESTAURANTS) {
      expect(ROUTES[restaurant.id]).toBeDefined();
    }
  });

  it("각 경로는 출발지 근방에서 시작해 후보 위치 근방에서 끝난다", () => {
    const TOLERANCE_DEGREES = 0.01; // 약 1km 이내 — 좌표 반올림/스냅 오차 허용

    for (const restaurant of RESTAURANTS) {
      const route = ROUTES[restaurant.id];
      const first = route.path[0];
      const last = route.path[route.path.length - 1];
      expect(first).toBeDefined();
      expect(last).toBeDefined();
      if (!first || !last) continue;

      expect(Math.abs(first.lat - ORIGIN.lat)).toBeLessThan(TOLERANCE_DEGREES);
      expect(Math.abs(first.lng - ORIGIN.lng)).toBeLessThan(TOLERANCE_DEGREES);

      expect(Math.abs(last.lat - restaurant.position.lat)).toBeLessThan(TOLERANCE_DEGREES);
      expect(Math.abs(last.lng - restaurant.position.lng)).toBeLessThan(TOLERANCE_DEGREES);
    }
  });

  it("거리와 소요 시간은 양수이며 70m/분 기준과 대략 일치한다", () => {
    for (const restaurant of RESTAURANTS) {
      const route = ROUTES[restaurant.id];
      expect(route.distance).toBeGreaterThan(0);
      expect(route.minutes).toBeGreaterThan(0);
      expect(route.minutes).toBe(Math.round(route.distance / 70));
    }
  });

  it("후보 id는 중복 없이 고유하다", () => {
    const ids = RESTAURANTS.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
