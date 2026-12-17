import { useEffect, useRef, useState } from "react";

import { loadKakaoMaps, type KakaoNamespace } from "@/lib/kakao";
import { ORIGIN, RESTAURANTS, type ChoiceId, type LatLng } from "@/lib/restaurants";
import { ROUTES } from "@/lib/routes";
import { computeFitPadding, computeFitPoints, clampZoomLevel } from "@/lib/map-fit";

interface VenueMapProps {
  selectedId: ChoiceId | null;
  onSelect: (id: ChoiceId) => void;
  /** 모바일 하단 상세 패널이 차지해 지도에서 가려지는 높이 (px) */
  reservedBottomPx?: number;
}

export function VenueMap({ selectedId, onSelect, reservedBottomPx = 0 }: VenueMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const kakaoRef = useRef<KakaoNamespace | null>(null);
  const mapRef = useRef<kakao.maps.Map | null>(null);
  const pinOverlaysRef = useRef<Map<ChoiceId, kakao.maps.CustomOverlay>>(new Map());
  const pinElementsRef = useRef<Map<ChoiceId, HTMLDivElement>>(new Map());
  const originOverlayRef = useRef<kakao.maps.CustomOverlay | null>(null);
  const polylineRef = useRef<kakao.maps.Polyline | null>(null);
  const selectedIdRef = useRef<ChoiceId | null>(selectedId);
  const reservedBottomPxRef = useRef(reservedBottomPx);

  const [loadError, setLoadError] = useState<string | null>(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    selectedIdRef.current = selectedId;
  }, [selectedId]);

  useEffect(() => {
    reservedBottomPxRef.current = reservedBottomPx;
  }, [reservedBottomPx]);

  // 지도 초기화 (최초 1회, 브라우저 전용)
  useEffect(() => {
    let cancelled = false;

    loadKakaoMaps()
      .then((kakaoNs) => {
        if (cancelled || !containerRef.current) return;
        kakaoRef.current = kakaoNs;

        const center = new kakaoNs.maps.LatLng(ORIGIN.lat, ORIGIN.lng);
        const map = new kakaoNs.maps.Map(containerRef.current, { center, level: 6 });
        mapRef.current = map;

        // 출발지 핀
        const originEl = document.createElement("div");
        originEl.className = "map-pin-origin";
        const originOverlay = new kakaoNs.maps.CustomOverlay({
          position: center,
          content: originEl,
          yAnchor: 0.5,
          xAnchor: 0.5,
          zIndex: 1,
        });
        originOverlay.setMap(map);
        originOverlayRef.current = originOverlay;

        // 후보 번호 핀
        RESTAURANTS.forEach((restaurant, index) => {
          const el = document.createElement("div");
          el.className = "map-pin";
          el.textContent = String(index + 1);
          el.dataset["active"] = "false";
          el.addEventListener("click", () => onSelect(restaurant.id));
          pinElementsRef.current.set(restaurant.id, el);

          const overlay = new kakaoNs.maps.CustomOverlay({
            position: new kakaoNs.maps.LatLng(restaurant.position.lat, restaurant.position.lng),
            content: el,
            yAnchor: 0.5,
            xAnchor: 0.5,
            zIndex: 2,
          });
          overlay.setMap(map);
          pinOverlaysRef.current.set(restaurant.id, overlay);
        });

        fitToSelection(
          kakaoNs,
          map,
          selectedIdRef.current,
          reservedBottomPxRef.current,
          containerRef.current,
        );
        setIsReady(true);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        const message = error instanceof Error ? error.message : "지도를 불러오지 못했어요";
        setLoadError(message);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 선택된 후보가 바뀌면 경로/핀 강조/지도 범위를 갱신
  useEffect(() => {
    const kakaoNs = kakaoRef.current;
    const map = mapRef.current;
    if (!kakaoNs || !map || !isReady) return;

    pinElementsRef.current.forEach((el, id) => {
      el.dataset["active"] = String(id === selectedId);
    });

    polylineRef.current?.setMap(null);
    polylineRef.current = null;

    if (selectedId) {
      const route = ROUTES[selectedId];
      const path = route.path.map((p) => new kakaoNs.maps.LatLng(p.lat, p.lng));
      const polyline = new kakaoNs.maps.Polyline({
        path,
        strokeWeight: 5,
        strokeColor: "#2f6b4f",
        strokeOpacity: 0.85,
        strokeStyle: "solid",
      });
      polyline.setMap(map);
      polylineRef.current = polyline;
    }

    fitToSelection(kakaoNs, map, selectedId, reservedBottomPxRef.current, containerRef.current);
  }, [selectedId, isReady]);

  // 컨테이너 리사이즈(모바일 상세 패널 열림/닫힘) 시 지도 영역 재조정
  useEffect(() => {
    const container = containerRef.current;
    const kakaoNs = kakaoRef.current;
    const map = mapRef.current;
    if (!container || !isReady) return undefined;

    const observer = new ResizeObserver(() => {
      map?.relayout();
      if (kakaoNs && map) {
        fitToSelection(kakaoNs, map, selectedIdRef.current, reservedBottomPxRef.current, container);
      }
    });
    observer.observe(container);

    return () => observer.disconnect();
  }, [isReady]);

  // reservedBottomPx 변경 시(패널 토글) 재조정
  useEffect(() => {
    const kakaoNs = kakaoRef.current;
    const map = mapRef.current;
    const container = containerRef.current;
    if (!kakaoNs || !map || !container || !isReady) return;
    map.relayout();
    fitToSelection(kakaoNs, map, selectedId, reservedBottomPx, container);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reservedBottomPx, isReady]);

  return (
    <div className="relative isolate h-full min-h-[320px] w-full overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
      <div ref={containerRef} className="h-full w-full" />
      {loadError && (
        <div className="absolute inset-0 flex items-center justify-center bg-[var(--surface)] p-4 text-center text-sm text-[var(--muted)]">
          지도를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.
        </div>
      )}
    </div>
  );
}

function fitToSelection(
  kakaoNs: KakaoNamespace,
  map: kakao.maps.Map,
  selectedId: ChoiceId | null,
  reservedBottomPx: number,
  container: HTMLDivElement | null,
) {
  const points: LatLng[] = selectedId
    ? [ORIGIN, RESTAURANTS.find((r) => r.id === selectedId)?.position ?? ORIGIN]
    : [ORIGIN, ...RESTAURANTS.map((r) => r.position)];

  const fitPoints = computeFitPoints(points);
  const bounds = new kakaoNs.maps.LatLngBounds();
  fitPoints.forEach((p) => bounds.extend(new kakaoNs.maps.LatLng(p.lat, p.lng)));

  const padding = computeFitPadding({
    containerHeight: container?.clientHeight ?? 480,
    reservedBottomPx,
  });

  map.setBounds(bounds, padding.top, padding.right, padding.bottom, padding.left);
  map.setLevel(clampZoomLevel(map.getLevel()));
}
