// Supabase 브라우저 클라이언트. 투표 저장/조회용 RPC와 vote_counts 뷰 구독에 사용합니다.
import { createClient } from "@supabase/supabase-js";

const url = import.meta.env["VITE_SUPABASE_URL"];
const publishableKey = import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"];

if (!url || !publishableKey) {
  // 개발 환경에서 .env 설정을 잊었을 때 바로 알 수 있도록 콘솔에 남깁니다.
  // (SSR 번들에서도 평가되므로 throw 대신 console.error만 사용합니다.)
  console.error(
    "VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY 환경 변수가 설정되지 않았습니다.",
  );
}

export const supabase = createClient(url ?? "", publishableKey ?? "");
