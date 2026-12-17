// 출발지와 후보 식당 데이터.
// 좌표는 WGS84 위도/경도이며, 카카오맵/구글맵 기준 주소에서 확인한 값입니다.

export type ChoiceId = "r1" | "r2" | "r3" | "r4" | "r5";

export interface LatLng {
  lat: number;
  lng: number;
}

// 출발지: 서울특별시 강남구 논현로 305
export const ORIGIN: LatLng = { lat: 37.492687, lng: 127.040437 };

export interface Restaurant {
  id: ChoiceId;
  name: string;
  category: string;
  address: string;
  position: LatLng;
  naverMapUrl: string;
}

export const RESTAURANTS: Restaurant[] = [
  {
    id: "r1",
    name: "서경한우프라자 역삼점",
    category: "소고기",
    address: "서울 강남구 논현로 420",
    position: { lat: 37.497813, lng: 127.038813 },
    naverMapUrl: "https://naver.me/xBwl4pVf",
  },
  {
    id: "r2",
    name: "해품장팔장어 도곡점",
    category: "장어",
    address: "서울 강남구 도곡동 542-1",
    position: { lat: 37.492688, lng: 127.042813 },
    naverMapUrl: "https://naver.me/5apDERBH",
  },
  {
    id: "r3",
    name: "든든아구 강남본점",
    category: "아구찜 해물찜",
    address: "서울 강남구 역삼로 140",
    position: { lat: 37.494313, lng: 127.034937 },
    naverMapUrl: "https://naver.me/53l3z7HY",
  },
  {
    id: "r4",
    name: "차이룸 강남점",
    category: "중식",
    address: "서울 강남구 강남대로 374",
    position: { lat: 37.496313, lng: 127.028813 },
    naverMapUrl: "https://naver.me/G8hZPE1x",
  },
  {
    id: "r5",
    name: "삼정호텔 마리스",
    category: "뷔페",
    address: "서울 강남구 봉은사로 150",
    position: { lat: 37.506062, lng: 127.031437 },
    naverMapUrl: "https://naver.me/F3TXU4sU",
  },
];

export function getRestaurant(id: ChoiceId): Restaurant {
  const found = RESTAURANTS.find((r) => r.id === id);
  if (!found) {
    throw new Error(`알 수 없는 후보 id: ${id}`);
  }
  return found;
}
