// 지도 영역 맞춤 유틸 (브라우저 전용). 최소 지리적 범위를 보장하고,
// SDK 줌 레벨과 뷰포트 패딩을 안전 범위로 제한합니다.
import type { LatLng } from "./restaurants";

const MIN_EXTENT_DEGREES = 300 / 111_000; // 최소 300m에 해당하는 위도 각도 근사치
const MIN_ZOOM_LEVEL = 3;
const MAX_ZOOM_LEVEL = 14;

export interface MapFitOptions {
  /** 지도 컨테이너의 실제 픽셀 높이 (상세 패널이 차지하는 하단 영역을 고려해 호출부에서 계산) */
  containerHeight?: number;
  /** 상세 패널이 열려 있을 때 지도 하단에서 가려지는 픽셀 높이 */
  reservedBottomPx?: number;
}

export interface FitBounds {
  points: LatLng[];
  paddingTop: number;
  paddingRight: number;
  paddingBottom: number;
  paddingLeft: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * 주어진 포인트들(출발지 + 목적지 등)을 모두 포함하면서 최소 범위를 보장하는
 * bounds 계산용 포인트 집합과 뷰포트 패딩 값을 만듭니다.
 */
export function computeFitPoints(points: LatLng[]): LatLng[] {
  if (points.length === 0) {
    return points;
  }

  const lats = points.map((p) => p.lat);
  const lngs = points.map((p) => p.lng);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);

  const latSpan = maxLat - minLat;
  const lngSpan = maxLng - minLng;

  const result = [...points];

  if (latSpan < MIN_EXTENT_DEGREES) {
    const centerLat = (minLat + maxLat) / 2;
    result.push(
      { lat: centerLat - MIN_EXTENT_DEGREES / 2, lng: minLng },
      { lat: centerLat + MIN_EXTENT_DEGREES / 2, lng: minLng },
    );
  }

  if (lngSpan < MIN_EXTENT_DEGREES) {
    const centerLng = (minLng + maxLng) / 2;
    result.push(
      { lat: minLat, lng: centerLng - MIN_EXTENT_DEGREES / 2 },
      { lat: minLat, lng: centerLng + MIN_EXTENT_DEGREES / 2 },
    );
  }

  return result;
}

/**
 * 지도 컨테이너 크기를 바탕으로 bounds에 적용할 패딩 값을 계산합니다.
 * 모바일에서 상세 패널이 열려 있을 때 하단 패딩을 늘려 핀이 패널에 가려지지 않게 합니다.
 */
export function computeFitPadding(options: MapFitOptions = {}): {
  top: number;
  right: number;
  bottom: number;
  left: number;
} {
  const containerHeight = options.containerHeight ?? 480;
  const reservedBottomPx = options.reservedBottomPx ?? 0;

  const basePadding = clamp(Math.round(containerHeight * 0.1), 24, 80);
  const bottomPadding = clamp(
    basePadding + reservedBottomPx,
    basePadding,
    Math.max(basePadding, Math.round(containerHeight * 0.6)),
  );

  return {
    top: basePadding,
    right: basePadding,
    bottom: bottomPadding,
    left: basePadding,
  };
}

/** SDK에 전달할 줌 레벨을 안전 범위(3~14)로 제한합니다. */
export function clampZoomLevel(level: number): number {
  return clamp(Math.round(level), MIN_ZOOM_LEVEL, MAX_ZOOM_LEVEL);
}
