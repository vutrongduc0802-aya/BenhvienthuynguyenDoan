import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';

export interface ApiRequestLike {
  method?: string;
  body?: unknown;
}

export interface ApiResponseLike {
  writableEnded?: boolean;
  setHeader: (name: string, value: string) => unknown;
  status: (code: number) => ApiResponseLike;
  json: (payload: unknown) => unknown;
  end?: () => unknown;
  on?: (event: string, listener: () => void) => unknown;
}

interface HistoryItem {
  sender: 'user' | 'support';
  text: string;
}

interface DepartmentContextItem {
  id: string;
  name: string;
  description: string;
  highlights?: string[];
  rooms?: string[];
}

interface DoctorContextItem {
  id: string;
  name: string;
  title: string;
  specialtyId: string;
  specialtyName: string;
  room?: string;
  experience?: string;
  workStatus?: string;
}

interface ChatDiagnosisRequest {
  message?: unknown;
  history?: unknown;
  departments?: unknown;
  doctors?: unknown;
  availableSlotsSummary?: unknown;
  newsSummary?: unknown;
  patientSummary?: unknown;
  hospitalContact?: unknown;
}

const VALID_URGENCIES = new Set(['emergency', 'soon', 'routine']);
const VALID_INTENTS = new Set([
  'symptom',
  'emergency',
  'schedule',
  'doctor_dept',
  'booking_lookup',
  'hospital_info',
]);
const VALID_PAGES = new Set(['dat-lich', 'tra-cuu', 'gioi-thieu', 'tin-tuc']);

function sanitizeString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

export async function handleChatDiagnosis(req: ApiRequestLike, res: ApiResponseLike): Promise<void> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(500).json({
      error: 'Dịch vụ trợ lý AI chưa được cấu hình khóa API (GEMINI_API_KEY) trên máy chủ.',
    });
    return;
  }

  let rawBody = req.body;
  if (typeof rawBody === 'string') {
    try {
      rawBody = JSON.parse(rawBody);
    } catch {
      res.status(400).json({ error: 'Dữ liệu JSON gửi lên không hợp lệ.' });
      return;
    }
  }

  const body = (rawBody && typeof rawBody === 'object' ? rawBody : {}) as ChatDiagnosisRequest;
  const message = sanitizeString(body.message, 1500);
  if (!message) {
    res.status(400).json({ error: 'Vui lòng nhập nội dung triệu chứng hoặc câu hỏi.' });
    return;
  }

  const rawHistory = Array.isArray(body.history) ? body.history.slice(-6) : [];
  const history: HistoryItem[] = rawHistory
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
    .map((item): HistoryItem => ({
      sender: item.sender === 'user' ? 'user' : 'support',
      text: sanitizeString(item.text, 600),
    }))
    .filter((item) => item.text.length > 0);

  const rawDepartments = Array.isArray(body.departments) ? body.departments.slice(0, 25) : [];
  const departments: DepartmentContextItem[] = rawDepartments
    .filter((d): d is Record<string, unknown> => Boolean(d) && typeof d === 'object')
    .map((d) => ({
      id: sanitizeString(d.id, 60),
      name: sanitizeString(d.name, 100),
      description: sanitizeString(d.description, 160),
      highlights: Array.isArray(d.highlights)
        ? d.highlights.map((h) => sanitizeString(h, 60)).filter(Boolean).slice(0, 3)
        : [],
      rooms: Array.isArray(d.rooms)
        ? d.rooms.map((r) => sanitizeString(r, 50)).filter(Boolean).slice(0, 6)
        : [],
    }))
    .filter((d) => d.id && d.name);

  const rawDoctors = Array.isArray(body.doctors) ? body.doctors.slice(0, 40) : [];
  const doctors: DoctorContextItem[] = rawDoctors
    .filter((d): d is Record<string, unknown> => Boolean(d) && typeof d === 'object')
    .map((d) => ({
      id: sanitizeString(d.id, 60),
      name: sanitizeString(d.name, 100),
      title: sanitizeString(d.title, 80),
      specialtyId: sanitizeString(d.specialtyId, 60),
      specialtyName: sanitizeString(d.specialtyName, 100),
      room: sanitizeString(d.room, 60),
      experience: sanitizeString(d.experience, 60),
      workStatus: sanitizeString(d.workStatus, 40),
    }))
    .filter((d) => d.id && d.name);

  const availableSlotsSummary = sanitizeString(body.availableSlotsSummary, 1800);
  const newsSummary = sanitizeString(body.newsSummary, 900);
  const patientSummary = sanitizeString(body.patientSummary, 800);

  const contactObj =
    body.hospitalContact && typeof body.hospitalContact === 'object'
      ? (body.hospitalContact as Record<string, unknown>)
      : {};
  const hotline = sanitizeString(contactObj.hotline, 40) || '1900 9095';
  const emergencyPhone = sanitizeString(contactObj.emergency, 40) || '0225 3859 135';
  const address =
    sanitizeString(contactObj.address, 240) ||
    'Thôn Bạch Đằng, Xã Thủy Sơn, Huyện Thủy Nguyên, Thành phố Hải Phòng';
  const email = sanitizeString(contactObj.email, 100) || 'bvdkthuynguyen@gmail.com';

  const todayStr = new Date().toLocaleDateString('vi-VN', {
    weekday: 'long',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: 'Asia/Ho_Chi_Minh',
  });
  const todayIso = new Date().toISOString().split('T')[0];

  const departmentDirectory = departments
    .map((d) => {
      const roomsStr = d.rooms && d.rooms.length > 0 ? ` | Phòng: ${d.rooms.join(', ')}` : '';
      return `- id: "${d.id}" | Tên: ${d.name}${roomsStr} | Mô tả: ${d.description.slice(0, 100)}`;
    })
    .join('\n');

  const doctorDirectory = doctors
    .map(
      (d) =>
        `- id: "${d.id}" | ${d.name} (${d.title}) | Khoa: ${d.specialtyName} [${d.specialtyId}] | Phòng: ${d.room || 'Theo phân công'} | TT: ${d.workStatus || 'Đang làm việc'}`
    )
    .join('\n');

  const historyTranscript =
    history.length > 0
      ? history
          .map((h) => `${h.sender === 'user' ? 'Người dùng' : 'Trợ lý'}: ${h.text}`)
          .join('\n')
      : 'Chưa có lịch sử hội thoại trước đó.';

  const systemInstruction = `Bạn là Trợ lý Y tế & Điều phối Thông minh của Bệnh viện Đa khoa Thủy Nguyên (Hải Phòng).
Thời gian hiện tại: ${todayStr} (ISO: ${todayIso}).

NGUYÊN TẮC CỐT LÕI (BẮT BUỘC TUÂN THỦ):
1. TRẢ LỜI ĐÚNG TRỌNG TÂM NGAY TỪ CÂU ĐẦU TIÊN:
   - Đọc kỹ câu hỏi của người dùng và ngữ cảnh lịch sử hội thoại.
   - Trả lời thẳng vào trọng tâm ngay 1–2 câu đầu của "reply". KHÔNG chào hỏi sáo rỗng, KHÔNG lặp lại câu hỏi, KHÔNG liệt kê thừa.
   - Nếu là câu hỏi nối tiếp ("phòng nào?", "bác sĩ nào?", "bao nhiêu tiền?"), nối trực tiếp với chủ đề lượt trước.

2. PHÂN LOẠI Ý ĐỊNH ("intent") CHÍNH XÁC:
   - "emergency": Đau thắt ngực, khó thở dữ dội, yếu liệt/nói ngọng đột ngột, co giật, mất ý thức, nôn ra máu, chảy máu nhiều, ngộ độc, đau bụng dữ dội cấp tính, sốt cao li bì... -> urgency="emergency", khuyên gọi Cấp cứu 24/7 (${emergencyPhone}) hoặc đến Khoa Cấp Cứu Hồi Sức Tích Cực ngay.
   - "symptom": Mô tả triệu chứng ban đầu -> chọn 1 "recommendedDepartmentId" sát nhất để người bệnh đặt lịch đúng khoa, 2–3 lưu ý chuẩn bị trước khi đến khám trong "possibleConditions" hoặc "careAdvice" (KHÔNG kê đơn thuốc, KHÔNG khẳng định chẩn đoán thay bác sĩ), 1 "disclaimer" ngắn khuyên đặt lịch khám bác sĩ. Nếu quá chung chung ("đau bụng"), hỏi 1–2 câu làm rõ ngắn trong "careAdvice".
   - "schedule": Lịch khám còn trống, lịch trực bác sĩ, ngày/giờ khám -> nêu thẳng ca khớp từ dữ liệu. possibleConditions=[], disclaimer="".
   - "doctor_dept": Hỏi bác sĩ/chuyên khoa/phòng nào -> nêu thẳng tên, học vị, khoa, phòng và tình trạng làm việc. possibleConditions=[], disclaimer="".
   - "booking_lookup": Đặt lịch, BHYT, thủ tục check-in, tra cứu lịch hẹn -> nêu thẳng hướng dẫn đặt lịch & tra cứu mã phiếu DK-.... possibleConditions=[], disclaimer="".
   - "hospital_info": Địa chỉ, hotline, email, tin tức/thông báo -> trả lời thẳng thông tin chính xác. possibleConditions=[], disclaimer="".

3. DỮ LIỆU CHÍNH THỨC BỆNH VIỆN (KHÔNG BỊA ĐẶT):
[Liên hệ & Quy định]:
- Địa chỉ: ${address}
- Tổng đài CSKH: ${hotline} · Cấp cứu 24/7: ${emergencyPhone} · Email: ${email}
- Giờ khám hành chính: T2–T6 (07:00–11:30 | 13:30–17:00). Cấp Cứu trực 24/7 cả T7, CN, Lễ.
- Đăng ký lịch khám trực tuyến: Hoàn toàn miễn phí khi đặt lịch trên web; tiếp nhận BHYT, VssID, CCCD gắn chíp tại quầy lễ tân khi đến làm thủ tục check-in.
- Đặt lịch: mục "Đăng Ký Lịch Khám"; Tra cứu phiếu hẹn: mục "Tra Cứu Lịch Hẹn" (nhập Mã phiếu DK-..., SĐT, CCCD hoặc BHYT) hoặc Cổng Bệnh nhân.

[Chuyên khoa]:
${departmentDirectory || '- id: "kham-benh" | Tên: Khoa Khám Bệnh'}

[Bác sĩ & Phòng khám]:
${doctorDirectory || 'Đội ngũ bác sĩ chuyên khoa của bệnh viện.'}

[Lịch trực & Khung giờ trống gần nhất]:
${availableSlotsSummary || 'Chưa ghi nhận khung giờ trống cụ thể trên hệ thống.'}

[Tin tức & Thông báo mới]:
${newsSummary || 'Chưa có thông báo mới.'}

[Người dùng hiện tại]:
${patientSummary || 'Khách vãng lai (chưa đăng nhập).'}

4. ĐỊNH DẠNG ĐẦU RA GỌN, CHẤT LƯỢNG:
   - "reply": súc tích 1–4 câu tiếng Việt chuẩn y khoa.
   - "careAdvice": 1–3 ý bổ trợ ngắn gọn sát câu hỏi.
   - "followUpSuggestions": 2–3 gợi ý ngắn (< 9 từ) sát ngữ cảnh.`;

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const reqStart = Date.now();
  const TOTAL_BUDGET_MS = 24000;
  const trace: string[] = [];
  let lastError: unknown = null;
  const activeControllers = new Set<AbortController>();

  const abortAllInFlight = () => {
    for (const ctrl of activeControllers) {
      try {
        ctrl.abort();
      } catch {
        // Ignore abort errors
      }
    }
    activeControllers.clear();
  };

  let clientClosed = false;
  if (typeof res.on === 'function') {
    res.on('close', () => {
      if (!res.writableEnded) {
        clientClosed = true;
        abortAllInFlight();
      }
    });
  }

  const validDeptIds = new Set(departments.map((d) => d.id));
  const validDocIds = new Set(doctors.map((d) => d.id));
  const userPrompt = `Lịch sử gần đây:\n${historyTranscript}\n\nCâu hỏi mới:\n${message}`;

  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      intent: {
        type: Type.STRING,
        description: "'symptom'|'emergency'|'schedule'|'doctor_dept'|'booking_lookup'|'hospital_info'",
      },
      reply: {
        type: Type.STRING,
        description: 'Trả lời thẳng trọng tâm 1-4 câu tiếng Việt.',
      },
      possibleConditions: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: '1-4 khả năng nếu symptom/emergency, ngược lại [].',
      },
      urgency: {
        type: Type.STRING,
        description: "'emergency'|'soon'|'routine'",
      },
      recommendedDepartmentId: {
        type: Type.STRING,
        description: 'ID khoa phù hợp nhất hoặc "".',
      },
      recommendedDoctorId: {
        type: Type.STRING,
        description: 'ID bác sĩ phù hợp nhất hoặc "".',
      },
      suggestedPage: {
        type: Type.STRING,
        description: "'dat-lich'|'tra-cuu'|'gioi-thieu'|'tin-tuc'|''",
      },
      careAdvice: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: '1-3 ý chi tiết/lời khuyên thiết thực.',
      },
      followUpSuggestions: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: '2-3 gợi ý câu hỏi tiếp ngắn (<9 từ).',
      },
      disclaimer: {
        type: Type.STRING,
        description: 'Khuyến cáo y khoa nếu symptom/emergency, ngược lại "".',
      },
    },
    required: [
      'intent',
      'reply',
      'possibleConditions',
      'urgency',
      'recommendedDepartmentId',
      'recommendedDoctorId',
      'suggestedPage',
      'careAdvice',
      'followUpSuggestions',
      'disclaimer',
    ],
  };

  const callModelOnce = async (
    label: string,
    model: string,
    thinkingLevel: ThinkingLevel | undefined,
    timeoutMs: number
  ) => {
    const attemptStart = Date.now();
    const attemptController = new AbortController();
    activeControllers.add(attemptController);
    let timedOut = false;
    const timeoutId = setTimeout(() => {
      timedOut = true;
      attemptController.abort();
    }, timeoutMs);

    try {
      const generatePromise = ai.models.generateContent({
        model,
        contents: userPrompt,
        config: {
          systemInstruction,
          abortSignal: attemptController.signal,
          ...(thinkingLevel ? { thinkingConfig: { thinkingLevel } } : {}),
          responseMimeType: 'application/json',
          responseSchema,
        },
      });
      const timeoutPromise = new Promise<never>((_, reject) => {
        attemptController.signal.addEventListener(
          'abort',
          () => reject(new Error(timedOut ? 'UPSTREAM_TIMEOUT' : 'ABORTED_BY_WINNER')),
          { once: true }
        );
      });
      const response = await Promise.race([generatePromise, timeoutPromise]);
      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new Error('EMPTY_MODEL_RESPONSE');
      }
      const cleanedJsonText = rawText
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();
      const parsed = JSON.parse(cleanedJsonText) as Record<string, unknown>;
      const elapsed = Date.now() - attemptStart;
      trace.push(`${label}:${model}:OK:${elapsed}ms`);
      return { model, label, elapsed, parsed };
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : String(err);
      const mappedErr =
        timedOut || (attemptController.signal.aborted && rawMsg.includes('AbortError'))
          ? new Error(timedOut ? 'UPSTREAM_TIMEOUT' : 'ABORTED_BY_WINNER')
          : err;
      const errText = mappedErr instanceof Error ? mappedErr.message : String(mappedErr);
      const shortErr = errText.replace(/[\r\n]+/g, ' ').slice(0, 90);
      trace.push(`${label}:${model}:ERR(${shortErr}):${Date.now() - attemptStart}ms`);
      throw mappedErr;
    } finally {
      clearTimeout(timeoutId);
      activeControllers.delete(attemptController);
    }
  };

  const isTransientError = (error: unknown): boolean => {
    const errText = error instanceof Error ? error.message : String(error);
    return (
      error instanceof SyntaxError ||
      errText.includes('503') ||
      errText.includes('500') ||
      errText.includes('404') ||
      errText.includes('NOT_FOUND') ||
      errText.includes('UNAVAILABLE') ||
      errText.includes('INTERNAL') ||
      errText.includes('high demand') ||
      errText.includes('UPSTREAM_TIMEOUT') ||
      errText.includes('EMPTY_MODEL_RESPONSE') ||
      errText.includes('ECONNRESET') ||
      errText.includes('ETIMEDOUT') ||
      errText.includes('fetch failed') ||
      errText.includes('429')
    );
  };

  const runHedgedWave = async (): Promise<{
    model: string;
    label: string;
    elapsed: number;
    parsed: Record<string, unknown>;
  }> => {
    return new Promise((resolve, reject) => {
      let settled = false;
      let finishedCount = 0;
      let inFlightScheduled = 1;
      let stallHedgeStarted = false;
      let altModelStarted = false;
      let hedgeTimer: ReturnType<typeof setTimeout> | undefined;

      const cleanup = () => {
        if (hedgeTimer) {
          clearTimeout(hedgeTimer);
          hedgeTimer = undefined;
        }
      };

      const finishSuccess = (result: {
        model: string;
        label: string;
        elapsed: number;
        parsed: Record<string, unknown>;
      }) => {
        if (settled) return;
        settled = true;
        cleanup();
        abortAllInFlight();
        resolve(result);
      };

      const maybeReject = (err: unknown) => {
        if (err instanceof Error && err.message === 'ABORTED_BY_WINNER') return;
        lastError = err;
        finishedCount += 1;
        if (!settled && finishedCount >= inFlightScheduled) {
          settled = true;
          cleanup();
          reject(err);
        }
      };

      const startStallHedge = () => {
        if (settled || stallHedgeStarted || clientClosed || res.writableEnded) return;
        stallHedgeStarted = true;
        inFlightScheduled += 1;
        const remaining = Math.min(7000, Math.max(3200, TOTAL_BUDGET_MS - (Date.now() - reqStart)));
        callModelOnce('H2a', 'gemini-3.5-flash-lite', undefined, remaining)
          .then(finishSuccess)
          .catch(maybeReject);
      };

      const startAltModelHedge = () => {
        if (settled || altModelStarted || clientClosed || res.writableEnded) return;
        altModelStarted = true;
        inFlightScheduled += 1;
        const remaining = Math.min(7500, Math.max(3200, TOTAL_BUDGET_MS - (Date.now() - reqStart)));
        callModelOnce('H2b', 'gemini-4-hydrogen', ThinkingLevel.LOW, remaining)
          .then(finishSuccess)
          .catch(maybeReject);
      };

      hedgeTimer = setTimeout(startAltModelHedge, 2500);

      callModelOnce('P1', 'gemini-3.5-flash-lite', undefined, 8000)
        .then(finishSuccess)
        .catch((err) => {
          if (!settled && isTransientError(err)) {
            startStallHedge();
            startAltModelHedge();
          }
          maybeReject(err);
        });
    });
  };

  let winner: {
    model: string;
    label: string;
    elapsed: number;
    parsed: Record<string, unknown>;
  } | null = null;

  try {
    winner = await runHedgedWave();
  } catch (err) {
    lastError = err;
    const remainingAfterWave1 = TOTAL_BUDGET_MS - (Date.now() - reqStart);
    if (
      !clientClosed &&
      !res.writableEnded &&
      isTransientError(err) &&
      remainingAfterWave1 >= 3500
    ) {
      await new Promise((r) => setTimeout(r, 400));
      if (!clientClosed && !res.writableEnded) {
        try {
          const wave2Timeout = Math.min(7000, Math.max(3200, TOTAL_BUDGET_MS - (Date.now() - reqStart)));
          winner = await Promise.any([
            callModelOnce('R3a', 'gemini-3.5-flash-lite', undefined, wave2Timeout),
            callModelOnce('R3b', 'gemini-4-hydrogen', ThinkingLevel.LOW, Math.min(8000, wave2Timeout + 1000)),
          ]);
          abortAllInFlight();
        } catch (aggErr: any) {
          lastError = aggErr?.errors?.[0] || aggErr;
          const remainingAfterWave2 = TOTAL_BUDGET_MS - (Date.now() - reqStart);
          if (
            !clientClosed &&
            !res.writableEnded &&
            isTransientError(lastError) &&
            remainingAfterWave2 >= 3200
          ) {
            await new Promise((r) => setTimeout(r, 900));
            if (!clientClosed && !res.writableEnded) {
              try {
                const wave3Timeout = Math.max(3000, TOTAL_BUDGET_MS - (Date.now() - reqStart));
                winner = await Promise.any([
                  callModelOnce('R4a', 'gemini-3.5-flash-lite', undefined, wave3Timeout),
                  callModelOnce('R4b', 'gemini-4-hydrogen', ThinkingLevel.LOW, wave3Timeout),
                ]);
                abortAllInFlight();
              } catch (w3Err: any) {
                lastError = w3Err?.errors?.[0] || w3Err;
              }
            }
          }
        }
      }
    }
  }

  abortAllInFlight();

  if (clientClosed || res.writableEnded) {
    return;
  }

  if (winner) {
    const { parsed, model, label, elapsed } = winner;
    const rawIntent = sanitizeString(parsed.intent, 30);
    const intent = VALID_INTENTS.has(rawIntent) ? rawIntent : 'hospital_info';
    const isMedical = intent === 'symptom' || intent === 'emergency';

    const deptId = sanitizeString(parsed.recommendedDepartmentId, 60);
    const docId = sanitizeString(parsed.recommendedDoctorId, 60);
    const urgencyRaw = sanitizeString(parsed.urgency, 20);
    const pageRaw = sanitizeString(parsed.suggestedPage, 30);

    const possibleConditions =
      isMedical && Array.isArray(parsed.possibleConditions)
        ? parsed.possibleConditions.map((x) => sanitizeString(x, 160)).filter(Boolean).slice(0, 4)
        : [];

    const disclaimerRaw = sanitizeString(parsed.disclaimer, 400);
    const disclaimer = isMedical
      ? disclaimerRaw ||
        'Thông tin chỉ mang tính sàng lọc tham khảo sơ bộ, không thay thế chẩn đoán trực tiếp từ bác sĩ.'
      : '';

    res.setHeader('X-AI-Model', model);
    res.setHeader('X-AI-Attempt', label);
    res.setHeader('X-AI-Latency-Ms', String(elapsed));
    res.setHeader('X-AI-Trace', trace.join(' | '));
    res.json({
      intent,
      reply:
        sanitizeString(parsed.reply, 2500) ||
        'Xin vui lòng nêu rõ hơn câu hỏi hoặc triệu chứng bạn đang cần hỗ trợ.',
      possibleConditions,
      urgency: VALID_URGENCIES.has(urgencyRaw) ? urgencyRaw : 'routine',
      recommendedDepartmentId: validDeptIds.has(deptId) ? deptId : '',
      recommendedDoctorId: validDocIds.has(docId) ? docId : '',
      suggestedPage: VALID_PAGES.has(pageRaw) ? pageRaw : '',
      careAdvice: Array.isArray(parsed.careAdvice)
        ? parsed.careAdvice.map((x) => sanitizeString(x, 300)).filter(Boolean).slice(0, 4)
        : [],
      followUpSuggestions: Array.isArray(parsed.followUpSuggestions)
        ? parsed.followUpSuggestions
            .map((x) => sanitizeString(x, 80))
            .filter(Boolean)
            .slice(0, 3)
        : [],
      disclaimer,
    });
    return;
  }

  res.setHeader('X-AI-Trace', trace.join(' | '));
  console.error('Gemini diagnosis chat error:', lastError);
  const errMessage = lastError instanceof Error ? lastError.message : String(lastError);
  if (
    errMessage.includes('PERMISSION_DENIED') ||
    errMessage.includes('API_KEY_INVALID') ||
    errMessage.includes('API key not valid')
  ) {
    res.status(401).json({
      error: 'Khóa API Gemini chưa hợp lệ hoặc chưa được cấp quyền. Vui lòng kiểm tra biến môi trường GEMINI_API_KEY.',
    });
    return;
  }
  if (errMessage.includes('RESOURCE_EXHAUSTED') || errMessage.includes('429')) {
    res.status(429).json({
      error: 'Dịch vụ AI đang hết hạn mức truy cập tạm thời. Vui lòng thử lại sau ít phút.',
    });
    return;
  }
  if (errMessage.includes('UPSTREAM_TIMEOUT')) {
    res.status(504).json({
      error: 'Hệ thống AI phản hồi chậm hơn dự kiến. Quý khách vui lòng bấm "Thử gửi lại" sau vài giây.',
    });
    return;
  }
  if (
    errMessage.includes('503') ||
    errMessage.includes('UNAVAILABLE') ||
    errMessage.includes('high demand') ||
    errMessage.includes('EMPTY_MODEL_RESPONSE') ||
    lastError instanceof SyntaxError
  ) {
    res.status(503).json({
      error: 'Hệ thống AI đang quá tải tạm thời. Quý khách vui lòng bấm "Thử gửi lại" sau vài giây.',
    });
    return;
  }
  res.status(500).json({
    error: 'Hệ thống trợ lý AI tạm thời gián đoạn. Quý khách vui lòng thử lại sau hoặc gọi tổng đài CSKH.',
  });
}
