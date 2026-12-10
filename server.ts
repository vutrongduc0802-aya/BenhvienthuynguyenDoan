import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { handleChatDiagnosis } from './api/_chatDiagnosisCore.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '128kb' }));

  app.post('/api/chat-diagnosis', async (req: Request, res: Response) => {
    await handleChatDiagnosis(req, res);
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, timestamp: new Date().toISOString() });
  });

  // Ensure unknown /api/* routes always return JSON instead of falling through to SPA HTML
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'Không tìm thấy endpoint API yêu cầu.' });
  });

  // Ensure JSON body parse / payload errors on /api/* return JSON instead of HTML
  app.use((err: any, req: Request, res: Response, next: (e?: any) => void) => {
    if (req.path.startsWith('/api')) {
      if (err?.type === 'entity.too.large') {
        res.status(413).json({ error: 'Dữ liệu gửi lên vượt quá kích thước cho phép.' });
        return;
      }
      if (err instanceof SyntaxError || err?.type === 'entity.parse.failed') {
        res.status(400).json({ error: 'Dữ liệu JSON gửi lên không hợp lệ.' });
        return;
      }
      res.status(500).json({ error: 'Lỗi xử lý yêu cầu trên máy chủ API.' });
      return;
    }
    next(err);
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
