import type { ApiRequestLike, ApiResponseLike } from './_chatDiagnosisCore.js';

export default function handler(_req: ApiRequestLike, res: ApiResponseLike): void {
  res.status(200).json({
    ok: true,
    hasGeminiKey: Boolean(process.env.GEMINI_API_KEY),
    timestamp: new Date().toISOString(),
  });
}
