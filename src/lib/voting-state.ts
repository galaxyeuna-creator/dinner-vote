// 헤더 투표 UI의 상태 전이를 담당하는 순수 리듀서.
// 지도 선택(둘러보기)과는 완전히 분리되어 있으며, RPC 호출 결과만 반영합니다.
import type { ChoiceId } from "./restaurants";

export type VotingState =
  | { status: "loading" }
  | { status: "selecting"; selectedId: ChoiceId | null }
  | { status: "submitting"; selectedId: ChoiceId }
  | { status: "voted"; choiceId: ChoiceId }
  | { status: "error"; message: string; previousSelectedId: ChoiceId | null };

export type VotingAction =
  | { type: "EXISTING_VOTE_LOADED"; choiceId: ChoiceId }
  | { type: "NO_EXISTING_VOTE" }
  | { type: "LOAD_FAILED"; message: string }
  | { type: "SELECT"; choiceId: ChoiceId }
  | { type: "SUBMIT" }
  | { type: "SUBMIT_SUCCEEDED"; choiceId: ChoiceId }
  | { type: "SUBMIT_REJECTED_ALREADY_VOTED"; choiceId: ChoiceId }
  | { type: "SUBMIT_FAILED"; message: string }
  | { type: "RECOVER" };

export const initialVotingState: VotingState = { status: "loading" };

export function votingReducer(state: VotingState, action: VotingAction): VotingState {
  switch (action.type) {
    case "EXISTING_VOTE_LOADED":
      return { status: "voted", choiceId: action.choiceId };

    case "NO_EXISTING_VOTE":
      return { status: "selecting", selectedId: null };

    case "LOAD_FAILED":
      return { status: "error", message: action.message, previousSelectedId: null };

    case "SELECT":
      if (state.status !== "selecting") {
        return state;
      }
      return { status: "selecting", selectedId: action.choiceId };

    case "SUBMIT":
      if (state.status !== "selecting" || !state.selectedId) {
        return state;
      }
      return { status: "submitting", selectedId: state.selectedId };

    case "SUBMIT_SUCCEEDED":
      return { status: "voted", choiceId: action.choiceId };

    case "SUBMIT_REJECTED_ALREADY_VOTED":
      // cast_vote가 false를 반환 = 이 기기는 이미 다른 선택으로 투표가 기록되어 있었음.
      // 서버 값을 신뢰해 voted 상태로 동기화합니다.
      return { status: "voted", choiceId: action.choiceId };

    case "SUBMIT_FAILED": {
      const previousSelectedId = state.status === "submitting" ? state.selectedId : null;
      return { status: "error", message: action.message, previousSelectedId };
    }

    case "RECOVER":
      return recoverFromError(state);

    default:
      return state;
  }
}

/** 에러 상태에서 재시도를 위해 selecting 상태로 되돌립니다 (이전 선택 유지). */
export function recoverFromError(state: VotingState): VotingState {
  if (state.status !== "error") {
    return state;
  }
  return { status: "selecting", selectedId: state.previousSelectedId };
}
