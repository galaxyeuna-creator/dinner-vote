// TanStack Start의 기본 서버 엔트리를 감싸 SSR 중 발생하는 예외를 안전하게 로깅합니다.
import { createStartHandler, defaultStreamHandler } from "@tanstack/react-start/server";
import type { Register } from "@tanstack/react-router";
import type { RequestHandler } from "@tanstack/react-start/server";

const handler = createStartHandler(defaultStreamHandler);

export type ServerEntry = { fetch: RequestHandler<Register> };

function createServerEntry(entry: ServerEntry): ServerEntry {
  return {
    async fetch(...args) {
      try {
        return await entry.fetch(...args);
      } catch (error) {
        console.error("[SSR] 처리되지 않은 서버 오류:", error);
        return new Response("Internal Server Error", { status: 500 });
      }
    },
  };
}

export default createServerEntry({ fetch: handler });
