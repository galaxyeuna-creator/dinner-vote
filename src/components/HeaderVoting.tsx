import { useEffect, useReducer, useState } from "react";

import { Button } from "@/components/ui/button";
import { getRestaurant, RESTAURANTS, type ChoiceId } from "@/lib/restaurants";
import { supabase } from "@/lib/supabase-client";
import { getOrCreateVoterId } from "@/lib/voter-session";
import { initialVotingState, votingReducer, type VotingAction } from "@/lib/voting-state";

type VoteCounts = Partial<Record<ChoiceId, number>>;

async function fetchMyVote(voterId: string): Promise<ChoiceId | null> {
  const { data, error } = await supabase.rpc("my_vote", { p_voter_id: voterId });
  if (error) throw error;
  const row = Array.isArray(data) ? data[0] : null;
  return (row?.choice_id as ChoiceId | undefined) ?? null;
}

async function fetchVoteCounts(): Promise<VoteCounts> {
  const { data, error } = await supabase.from("vote_counts").select("choice_id, count");
  if (error) throw error;
  const counts: VoteCounts = {};
  for (const row of data ?? []) {
    const choiceId = row["choice_id"] as ChoiceId;
    counts[choiceId] = row["count"] as number;
  }
  return counts;
}

export function HeaderVoting() {
  const [state, dispatch] = useReducer(votingReducer, initialVotingState);
  const [counts, setCounts] = useState<VoteCounts>({});

  // 초기 로드: 이 기기의 기존 투표 여부 확인 + 전체 집계 가져오기
  useEffect(() => {
    let cancelled = false;

    async function run() {
      try {
        const voterId = getOrCreateVoterId();
        const existing = await fetchMyVote(voterId);
        if (cancelled) return;
        const action: VotingAction = existing
          ? { type: "EXISTING_VOTE_LOADED", choiceId: existing }
          : { type: "NO_EXISTING_VOTE" };
        dispatch(action);
      } catch (error) {
        if (cancelled) return;
        const message = error instanceof Error ? error.message : "투표 정보를 불러오지 못했습니다.";
        dispatch({ type: "LOAD_FAILED", message });
      }
    }

    void run();
    return () => {
      cancelled = true;
    };
  }, []);

  // 집계 로드 및 실시간 구독
  useEffect(() => {
    let cancelled = false;

    fetchVoteCounts()
      .then((c) => {
        if (!cancelled) setCounts(c);
      })
      .catch(() => {
        // 집계 로드 실패는 치명적이지 않으므로 조용히 무시 (투표 자체는 계속 가능)
      });

    const channel = supabase
      .channel("votes-changes")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "votes" }, () => {
        fetchVoteCounts()
          .then((c) => {
            if (!cancelled) setCounts(c);
          })
          .catch(() => {});
      })
      .subscribe();

    return () => {
      cancelled = true;
      void supabase.removeChannel(channel);
    };
  }, []);

  function handleSelect(choiceId: ChoiceId) {
    dispatch({ type: "SELECT", choiceId });
  }

  async function handleSubmit() {
    if (state.status !== "selecting" || !state.selectedId) return;
    const choiceId = state.selectedId;
    dispatch({ type: "SUBMIT" });

    try {
      const voterId = getOrCreateVoterId();
      const { data, error } = await supabase.rpc("cast_vote", {
        p_voter_id: voterId,
        p_choice_id: choiceId,
      });
      if (error) throw error;

      if (data === true) {
        dispatch({ type: "SUBMIT_SUCCEEDED", choiceId });
      } else {
        // 이미 이 기기로 투표된 적이 있음 — 서버의 실제 값으로 동기화
        const actual = await fetchMyVote(voterId);
        dispatch({
          type: "SUBMIT_REJECTED_ALREADY_VOTED",
          choiceId: actual ?? choiceId,
        });
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "투표 제출에 실패했습니다.";
      dispatch({ type: "SUBMIT_FAILED", message });
    }
  }

  if (state.status === "loading") {
    return (
      <div className="flex items-center gap-2 text-sm text-[var(--muted)]">
        투표 정보를 불러오는 중…
      </div>
    );
  }

  if (state.status === "error") {
    return (
      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 text-sm">
        <span className="text-[var(--danger)]">{state.message}</span>
        <Button size="sm" variant="outline" onClick={() => dispatch({ type: "RECOVER" })}>
          다시 시도
        </Button>
      </div>
    );
  }

  if (state.status === "voted") {
    const restaurant = getRestaurant(state.choiceId);
    const total = totalVotes(counts);
    const results = [...RESTAURANTS]
      .map((r) => ({ ...r, count: counts[r.id] ?? 0 }))
      .sort((a, b) => b.count - a.count);

    return (
      <div className="flex flex-col gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 text-sm">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium text-[var(--brand)]">투표 완료</span>
          <span>
            {restaurant.name}에 투표했어요. 총 {total}명이 투표했습니다.
          </span>
        </div>
        <div className="flex flex-col gap-2">
          {results.map((r) => {
            const pct = total > 0 ? Math.round((r.count / total) * 100) : 0;
            const isMine = r.id === state.choiceId;
            return (
              <div key={r.id} className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-xs">
                  <span className={isMine ? "font-medium text-[var(--brand)]" : ""}>
                    {r.name}
                    {isMine && " (내 투표)"}
                  </span>
                  <span className="text-[var(--muted)]">
                    {r.count}표 ({pct}%)
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--border)]">
                  <div
                    className="h-full rounded-full bg-[var(--brand)]"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  const selectedId = state.selectedId;
  const isSubmitting = state.status === "submitting";

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3">
      <div className="flex flex-wrap gap-2">
        {RESTAURANTS.map((restaurant) => (
          <Button
            key={restaurant.id}
            type="button"
            variant="pill"
            size="sm"
            data-active={selectedId === restaurant.id}
            disabled={isSubmitting}
            onClick={() => handleSelect(restaurant.id)}
          >
            {restaurant.name}
            {typeof counts[restaurant.id] === "number" && (
              <span className="text-xs opacity-70"> ({counts[restaurant.id]})</span>
            )}
          </Button>
        ))}
      </div>
      <div>
        <Button
          type="button"
          size="sm"
          disabled={!selectedId || isSubmitting}
          onClick={() => void handleSubmit()}
        >
          {isSubmitting ? "제출 중…" : "투표하기"}
        </Button>
      </div>
    </div>
  );
}

function totalVotes(counts: VoteCounts): number {
  return Object.values(counts).reduce((sum: number, n) => sum + (n ?? 0), 0);
}
