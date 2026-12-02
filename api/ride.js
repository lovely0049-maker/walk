export default async function handler(req, res) {
  // 브라우저 CORS 사전 요청(Preflight) 허용
  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  // POST 요청만 허용
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method Not Allowed. POST 요청만 지원합니다." });
  }

  // Vercel 환경변수에서 실제 TMAP 인증키 읽기 (코드 내부 키 미노출)
  const apiKey = process.env.TMAP_APP_KEY;
  if (!apiKey) {
    return res.status(500).json({
      error: "서버에 TMAP_APP_KEY 환경변수가 설정되지 않았습니다."
    });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});

    // 요청 좌표가 없으면 강원대 원주캠퍼스 생활관 -> w6 기본 좌표 적용
    const startX = String(body.startX ?? "127.92145");
    const startY = String(body.startY ?? "37.30562");
    const endX = String(body.endX ?? "127.92512");
    const endY = String(body.endY ?? "37.30515");
    const startName = encodeURIComponent(body.startName || "생활관(기숙사)");
    const endName = encodeURIComponent(body.endName || "강원대 원주캠퍼스 w6");

    const tmapPayload = {
      startX,
      startY,
      endX,
      endY,
      reqCoordType: "WGS84GEO",
      resCoordType: "WGS84GEO",
      startName,
      endName
    };

    if (body.passList) {
      tmapPayload.passList = String(body.passList);
    }

    const tmapResponse = await fetch(
      "https://apis.openapi.sk.com/tmap/routes/pedestrian?version=1",
      {
        method: "POST",
        headers: {
          "Accept": "application/json",
          "Content-Type": "application/json",
          "appKey": apiKey
        },
        body: JSON.stringify(tmapPayload)
      }
    );

    if (!tmapResponse.ok) {
      const errorDetail = await tmapResponse.text();
      return res.status(tmapResponse.status).json({
        error: "TMAP 보행자 경로 API 호출 실패",
        detail: errorDetail
      });
    }

    const geoJsonData = await tmapResponse.json();
    return res.status(200).json(geoJsonData);
  } catch (err) {
    return res.status(500).json({
      error: "경로 데이터를 처리하는 중 서버 오류가 발생했습니다.",
      message: err.message
    });
  }
}
