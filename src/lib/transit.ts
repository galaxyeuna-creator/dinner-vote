// 출발지(서울특별시 강남구 논현로 305)에서 각 후보까지의 대중교통(버스) 경로를
// 개발 시점에 카카오맵 길찾기(대중교통)로 1회 조회해 하드코딩한 데이터입니다.
// 환승 없이 가는 최단 경로 기준이며, 택시는 포함하지 않습니다(도보/버스만).
import type { ChoiceId } from "./restaurants";

export type BusType = "trunk" | "branch" | "village" | "express" | "circular";

export interface BusLine {
  /** 버스 번호 (예: "147", "강남07") */
  number: string;
  /** 버스 종류 — 서울 버스 색상 체계 기준 */
  type: BusType;
}

export interface TransitInfo {
  /** 총 소요 시간 (분, 도보 + 버스 포함) */
  totalMinutes: number;
  /** 정류장까지 걷는 시간 (분) */
  walkMinutes: number;
  /** 요금 표기 (예: "1,500원", "1,200원~1,500원") */
  fare: string;
  /** 승차 정류장 이름 */
  boardStop: string;
  /** 하차 정류장 이름 */
  alightStop: string;
  /** 탈 수 있는 버스 노선 목록 */
  buses: BusLine[];
}

/** 버스 종류별 표시 라벨 */
export const BUS_TYPE_LABEL: Record<BusType, string> = {
  trunk: "간선",
  branch: "지선",
  village: "마을",
  express: "광역",
  circular: "순환",
};

export const TRANSIT_ROUTES: Record<ChoiceId, TransitInfo> = {
  // 서경한우프라자 역삼점
  r1: {
    totalMinutes: 7,
    walkMinutes: 5,
    fare: "1,500원",
    boardStop: "총지사 정류장",
    alightStop: "영동중앙교회 정류장",
    buses: [
      { number: "147", type: "trunk" },
      { number: "463", type: "trunk" },
      { number: "4211", type: "branch" },
    ],
  },
  // 해품장팔장어 도곡점
  r2: {
    totalMinutes: 7,
    walkMinutes: 5,
    fare: "1,200원~1,500원",
    boardStop: "도곡1동주민센터.역삼럭키아파트 정류장",
    alightStop: "도곡1차아이파크.도곡중학교 정류장",
    buses: [
      { number: "강남07", type: "village" },
      { number: "340", type: "trunk" },
      { number: "420", type: "trunk" },
      { number: "461", type: "trunk" },
      { number: "4432", type: "branch" },
    ],
  },
  // 든든아구 강남본점
  r3: {
    totalMinutes: 11,
    walkMinutes: 10,
    fare: "1,500원",
    boardStop: "역삼럭키아파트.역삼월드메르디앙아파트 정류장",
    alightStop: "역삼어울림아파트 정류장",
    buses: [
      { number: "420", type: "trunk" },
      { number: "4432", type: "branch" },
    ],
  },
  // 차이룸 강남점
  r4: {
    totalMinutes: 14,
    walkMinutes: 6,
    fare: "1,500원",
    boardStop: "역삼럭키아파트.역삼월드메르디앙아파트 정류장",
    alightStop: "신분당선강남역 정류장",
    buses: [{ number: "420", type: "trunk" }],
  },
  // 삼정호텔 마리스
  r5: {
    totalMinutes: 18,
    walkMinutes: 11,
    fare: "1,500원",
    boardStop: "총지사 정류장",
    alightStop: "언주역6번출구.차병원 정류장",
    buses: [
      { number: "147", type: "trunk" },
      { number: "463", type: "trunk" },
      { number: "4211", type: "branch" },
    ],
  },
};
