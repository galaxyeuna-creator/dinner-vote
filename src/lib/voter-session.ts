// 기기별 투표자 식별자 (브라우저 전용). localStorage에 UUID를 저장해
// 같은 기기에서의 재투표를 방지하는 데 사용합니다. 서버의 my_vote RPC가
// 진짜 기준이며, 이 값은 그 조회를 위한 키일 뿐입니다.
const STORAGE_KEY = "cedu-hoesik-vote:voter-id";

function createId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  // 아주 오래된 브라우저를 위한 대체 구현
  return `voter-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * 이 기기의 투표자 식별자를 가져오거나 새로 만들어 localStorage에 저장합니다.
 * 브라우저에서만 호출해야 합니다 (SSR 환경에서는 호출하지 마세요).
 */
export function getOrCreateVoterId(): string {
  if (typeof window === "undefined") {
    throw new Error("getOrCreateVoterId는 브라우저에서만 호출할 수 있습니다.");
  }

  try {
    const existing = window.localStorage.getItem(STORAGE_KEY);
    if (existing) {
      return existing;
    }
    const created = createId();
    window.localStorage.setItem(STORAGE_KEY, created);
    return created;
  } catch {
    // localStorage를 사용할 수 없는 환경(프라이빗 모드 등)에서는 메모리상 임시 id를 반환합니다.
    // 새로고침 시 재투표가 가능해질 수 있으나, 서버의 cast_vote가 최종 방어선입니다.
    return createId();
  }
}
