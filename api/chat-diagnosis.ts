import type { ApiRequestLike, ApiResponseLike } from './_chatDiagnosisCore.js';
import { handleChatDiagnosis } from './_chatDiagnosisCore.js';

export default async function handler(req: ApiRequestLike, res: ApiResponseLike): Promise<void> {
  if (req.method === 'OPTIONS') {
    res.status(204);
    if (typeof res.end === 'function') {
      res.end();
    } else {
      res.json({});
    }
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Phương thức không được hỗ trợ.' });
    return;
  }

  try {
    await handleChatDiagnosis(req, res);
  } catch (err) {
    console.error('Unhandled /api/chat-diagnosis error:', err);
    if (!res.writableEnded) {
      res.status(500).json({
        error: 'Lỗi khởi chạy dịch vụ AI trên máy chủ. Vui lòng kiểm tra cấu hình GEMINI_API_KEY và thử lại.',
      });
    }
  }
}
