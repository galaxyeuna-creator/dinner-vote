import { useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";

import { HeaderVoting } from "@/components/HeaderVoting";
import { VenueMap } from "@/components/VenueMap";
import { getRestaurant, type ChoiceId } from "@/lib/restaurants";
import { ROUTES } from "@/lib/routes";
import { BUS_TYPE_LABEL, TRANSIT_ROUTES, type BusType } from "@/lib/transit";

const BUS_TYPE_COLOR_CLASS: Record<BusType, string> = {
  trunk: "bg-[var(--bus-trunk)] text-[var(--bus-trunk-foreground)]",
  branch: "bg-[var(--bus-branch)] text-[var(--bus-branch-foreground)]",
  village: "bg-[var(--bus-village)] text-[var(--bus-village-foreground)]",
  express: "bg-[var(--bus-express)] text-[var(--bus-express-foreground)]",
  circular: "bg-[var(--bus-circular)] text-[var(--bus-circular-foreground)]",
};

export const Route = createFileRoute("/")({
  component: HomePage,
});

function HomePage() {
  const [selectedId, setSelectedId] = useState<ChoiceId | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const [reservedBottomPx, setReservedBottomPx] = useState(0);

  // 모바일에서 상세 패널이 열렸을 때 그 높이만큼 지도 하단 패딩을 확보합니다.
  useEffect(() => {
    const panel = panelRef.current;
    if (!panel || !selectedId) {
      setReservedBottomPx(0);
      return undefined;
    }

    const update = () => setReservedBottomPx(panel.offsetHeight);
    update();

    const observer = new ResizeObserver(update);
    observer.observe(panel);
    return () => observer.disconnect();
  }, [selectedId]);

  const selected = selectedId ? getRestaurant(selectedId) : null;
  const route = selectedId ? ROUTES[selectedId] : null;
  const transit = selectedId ? TRANSIT_ROUTES[selectedId] : null;

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col gap-4 p-4">
      <header className="flex flex-col gap-2">
        <h1 className="text-xl font-bold">쎄듀 회식투표</h1>
        <p className="text-sm text-[var(--muted)]">
          12월 22일 저녁 회식 장소를 투표해 주세요. 지도 핀을 눌러 도보 경로와 상세 정보를 확인할 수
          있어요.
        </p>
      </header>

      <HeaderVoting />

      <div className="relative h-[60vh] min-h-[360px] w-full">
        <VenueMap
          selectedId={selectedId}
          onSelect={setSelectedId}
          reservedBottomPx={reservedBottomPx}
        />

        {selected && route && (
          <div
            ref={panelRef}
            className="absolute inset-x-0 bottom-0 flex flex-col gap-1 rounded-t-xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)]"
          >
            <h2 className="text-lg font-semibold">
              {selected.name}
              <span className="ml-1 text-sm font-normal text-[var(--muted)]">
                ({selected.category})
              </span>
            </h2>
            <p className="text-sm text-[var(--muted)]">{selected.address}</p>
            <p className="text-sm">
              출발지에서 도보 약 {route.minutes}분 ({route.distance}m)
            </p>
            {transit && (
              <div className="flex flex-col gap-1 border-t border-[var(--border)] pt-2 text-sm">
                <p className="text-[var(--muted)]">
                  버스로는 약 {transit.totalMinutes}분 (도보 {transit.walkMinutes}분 포함,{" "}
                  {transit.fare})
                </p>
                <div className="flex flex-wrap items-center gap-1.5">
                  {transit.buses.map((bus) => (
                    <span
                      key={bus.number}
                      className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs font-semibold ${BUS_TYPE_COLOR_CLASS[bus.type]}`}
                    >
                      <span className="rounded-sm bg-black/15 px-1 text-[10px] font-medium">
                        {BUS_TYPE_LABEL[bus.type]}
                      </span>
                      {bus.number}
                    </span>
                  ))}
                </div>
                <p className="text-xs text-[var(--muted)]">
                  {transit.boardStop} → {transit.alightStop}
                </p>
              </div>
            )}
            <a
              href={selected.naverMapUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-1 text-sm font-medium text-[var(--brand)] underline underline-offset-2"
            >
              네이버 지도에서 보기
            </a>
          </div>
        )}
      </div>

      <section className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4 text-sm text-[var(--muted)]">
        <h2 className="mb-2 font-semibold text-[var(--foreground)]">이용 안내</h2>
        <ul className="list-disc space-y-1 pl-4">
          <li>투표는 기기당 한 번만 가능하며, 제출 후에는 변경할 수 없습니다.</li>
          <li>도보 경로와 소요 시간은 출발지(강남구 논현로 305) 기준으로 미리 계산되었습니다.</li>
        </ul>
      </section>
    </main>
  );
}
