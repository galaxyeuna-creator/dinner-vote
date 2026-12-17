// 카카오맵 SDK 로딩 및 Places 검색 (브라우저 전용 — effect/이벤트 핸들러 안에서만 호출)
//
// 이 키는 브라우저에 노출되는 공개 JavaScript 키이며, 카카오 개발자 콘솔의
// 플랫폼 도메인 등록으로 보호됩니다. REST API 키/Admin 키는 사용하지 않습니다.
export const KAKAO_KEY = "831f2b0af6ecabe9056a4645fb938534";

const SDK_SRC = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${KAKAO_KEY}&autoload=false&libraries=services`;

declare global {
  interface Window {
    kakao?: typeof kakao;
  }
}

// 카카오맵 SDK의 타입 선언은 전역 네임스페이스로 제공되지 않으므로 최소한의 형태만 선언합니다.
// eslint-disable-next-line @typescript-eslint/no-namespace -- 전역 SDK(window.kakao)의 앰비언트 타입 선언
declare namespace kakao.maps {
  function load(callback: () => void): void;

  class LatLng {
    constructor(lat: number, lng: number);
    getLat(): number;
    getLng(): number;
  }

  class LatLngBounds {
    extend(latlng: LatLng): void;
  }

  class Map {
    constructor(container: HTMLElement, options: { center: LatLng; level: number });
    setBounds(
      bounds: LatLngBounds,
      paddingTop?: number,
      paddingRight?: number,
      paddingBottom?: number,
      paddingLeft?: number,
    ): void;
    setCenter(latlng: LatLng): void;
    setLevel(level: number): void;
    getLevel(): number;
    relayout(): void;
  }

  class CustomOverlay {
    constructor(options: {
      position: LatLng;
      content: HTMLElement | string;
      yAnchor?: number;
      xAnchor?: number;
      zIndex?: number;
    });
    setMap(map: Map | null): void;
  }

  class Polyline {
    constructor(options: {
      path: LatLng[];
      strokeWeight?: number;
      strokeColor?: string;
      strokeOpacity?: number;
      strokeStyle?: string;
    });
    setMap(map: Map | null): void;
  }

  // eslint-disable-next-line @typescript-eslint/no-namespace -- 앰비언트 SDK 타입 선언
  namespace event {
    function addListener(target: unknown, type: string, handler: () => void): void;
  }

  // eslint-disable-next-line @typescript-eslint/no-namespace -- 앰비언트 SDK 타입 선언
  namespace services {
    enum Status {
      OK = "OK",
      ZERO_RESULT = "ZERO_RESULT",
      ERROR = "ERROR",
    }

    interface PlacesSearchResultItem {
      place_name: string;
      address_name: string;
      road_address_name: string;
      x: string; // 경도
      y: string; // 위도
    }

    class Places {
      keywordSearch(
        keyword: string,
        callback: (data: PlacesSearchResultItem[], status: Status) => void,
      ): void;
    }
  }
}

export type KakaoNamespace = typeof kakao;

let sdkLoadPromise: Promise<KakaoNamespace> | null = null;

/**
 * 카카오맵 SDK를 1회만 로드하고 `kakao.maps.load` 콜백까지 기다린 뒤 네임스페이스를 반환합니다.
 * 브라우저에서만 호출해야 합니다 (SSR 환경에서 호출 시 reject).
 */
export function loadKakaoMaps(): Promise<KakaoNamespace> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("loadKakaoMaps는 브라우저에서만 호출할 수 있습니다."));
  }

  if (window.kakao?.maps?.Map) {
    return Promise.resolve(window.kakao);
  }

  if (sdkLoadPromise) {
    return sdkLoadPromise;
  }

  sdkLoadPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${SDK_SRC}"]`);
    const script = existing ?? document.createElement("script");

    const onLoad = () => {
      if (!window.kakao) {
        reject(new Error("카카오맵 SDK 로드에 실패했습니다."));
        return;
      }
      window.kakao.maps.load(() => {
        resolve(window.kakao as KakaoNamespace);
      });
    };

    const onError = () => {
      sdkLoadPromise = null;
      reject(new Error("카카오맵 SDK 스크립트를 불러오지 못했습니다."));
    };

    if (!existing) {
      script.src = SDK_SRC;
      script.async = true;
      document.head.appendChild(script);
    }

    script.addEventListener("load", onLoad, { once: true });
    script.addEventListener("error", onError, { once: true });
  });

  return sdkLoadPromise;
}
