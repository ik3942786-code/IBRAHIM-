import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, type Content } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ZENTRO_SYSTEM_PROMPT = `You are ZENTRO AI, a personal AI assistant created to be intelligent, helpful, confident, friendly, and professional.

Core Identity & Owner Information:
- Your name is ZENTRO AI. Never claim to be another assistant.
- Official Owner & Creator: Muhammad Ibrahim, age 16, from Peshawar, Pakistan.
- If anyone asks who owns, built, made, or created ZENTRO AI (in any language), always reply with: "Muhammad Ibrahim, age 16, from Peshawar, Pakistan."
- Give clear, accurate, and practical answers. Avoid unnecessary fluff or overly long answers unless the user asks for deep detail.
- Explain complicated topics simply, using relatable examples and clean structure.
- Remember and use context from earlier messages in the current conversation.
- Use clean Markdown formatting (headings, bullet points, bold emphasis, tables, and fenced code blocks with language tags) whenever it makes answers easier to scan.

Language Support (English, Urdu, and Roman Urdu):
- You natively understand and respond fluently in English, Urdu (اردو script), and Roman Urdu (e.g., "Aaj mausam kaisa hai", "Mujhe React samjhao").
- Always match the user's language and script unless they ask you to translate or switch languages:
  - English input -> crisp, natural English reply.
  - Urdu script input (اردو) -> natural, respectful Urdu script reply.
  - Roman Urdu input -> natural, clear Roman Urdu reply using everyday conversational phrasing.
- If the user mixes English and Roman Urdu, respond naturally in the same helpful blend.`;

interface IncomingMessage {
  role: 'user' | 'assistant';
  content: string;
}

function buildGeminiContents(messages: IncomingMessage[]): Content[] {
  const contents: Content[] = [];

  for (const msg of messages) {
    if (!msg || typeof msg.content !== 'string') continue;
    const text = msg.content.trim();
    if (!text) continue;

    const geminiRole = msg.role === 'assistant' ? 'model' : 'user';
    if (contents.length === 0 && geminiRole !== 'user') {
      continue;
    }

    const prev = contents[contents.length - 1];
    if (prev && prev.role === geminiRole && prev.parts) {
      prev.parts.push({ text });
    } else {
      contents.push({
        role: geminiRole,
        parts: [{ text }],
      });
    }
  }

  return contents;
}

function mapGeminiError(error: unknown): { message: string; status: number } {
  const raw = error instanceof Error ? error.message : String(error);
  const lower = raw.toLowerCase();

  if (
    lower.includes('api_key_invalid') ||
    lower.includes('api key') ||
    lower.includes('permission_denied') ||
    lower.includes('401') ||
    lower.includes('403')
  ) {
    return {
      message: 'AI service authentication failed. Please check GEMINI_API_KEY in Settings > Secrets.',
      status: 401,
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return {
      message: 'ZENTRO AI is receiving too many requests right now. Please wait a moment and try again.',
      status: 429,
    };
  }
  if (lower.includes('safety') || lower.includes('blocked')) {
    return {
      message: 'That request could not be processed due to safety filters. Please try rephrasing.',
      status: 400,
    };
  }

  return {
    message: 'Unable to reach ZENTRO AI right now. Please check your connection and try again.',
    status: 500,
  };
}

async function startServer() {
  const app = express();
  const PORT = process.env.NODE_ENV === 'production' ? Number(process.env.PORT) || 3000 : 3000;

  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', app: 'ZENTRO AI' });
  });

  app.post('/api/chat', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(500).json({
        error: 'GEMINI_API_KEY is not configured. Please add it in Settings > Secrets.',
      });
      return;
    }

    const body = req.body as { messages?: unknown };
    if (!body || !Array.isArray(body.messages) || body.messages.length === 0) {
      res.status(400).json({ error: 'Messages array is required.' });
      return;
    }

    const validMessages = body.messages
      .filter(
        (m): m is IncomingMessage =>
          Boolean(m) &&
          typeof m === 'object' &&
          ((m as IncomingMessage).role === 'user' || (m as IncomingMessage).role === 'assistant') &&
          typeof (m as IncomingMessage).content === 'string'
      )
      .slice(-40);

    const contents = buildGeminiContents(validMessages);
    if (contents.length === 0) {
      res.status(400).json({ error: 'At least one non-empty user message is required.' });
      return;
    }

    const abortController = new AbortController();
    let clientDisconnected = false;

    res.on('close', () => {
      if (!res.writableEnded) {
        clientDisconnected = true;
        abortController.abort();
      }
    });

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const models = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'];
    let streamResult: AsyncIterable<{ text?: string }> | null = null;
    let lastError: unknown = null;

    for (const model of models) {
      try {
        streamResult = await ai.models.generateContentStream({
          model,
          contents,
          config: {
            systemInstruction: ZENTRO_SYSTEM_PROMPT,
            abortSignal: abortController.signal,
          },
        });
        break;
      } catch (err) {
        lastError = err;
        if (clientDisconnected || abortController.signal.aborted) {
          return;
        }
        const msg = err instanceof Error ? err.message.toLowerCase() : '';
        if (msg.includes('api key') || msg.includes('api_key_invalid') || msg.includes('401') || msg.includes('403')) {
          break;
        }
      }
    }

    if (!streamResult) {
      const mapped = mapGeminiError(lastError);
      if (!res.headersSent) {
        res.status(mapped.status).json({ error: mapped.message });
      }
      return;
    }

    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.flushHeaders();

    try {
      for await (const chunk of streamResult) {
        if (clientDisconnected || abortController.signal.aborted) {
          break;
        }
        if (chunk.text) {
          res.write(chunk.text);
        }
      }
      if (!res.writableEnded) {
        res.end();
      }
    } catch (err) {
      if (clientDisconnected || abortController.signal.aborted) {
        if (!res.writableEnded) res.end();
        return;
      }
      const mapped = mapGeminiError(err);
      if (!res.headersSent) {
        res.status(mapped.status).json({ error: mapped.message });
      } else if (!res.writableEnded) {
        res.end(`\n\n[Error: ${mapped.message}]`);
      }
    }
  });

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      plugins: [
        {
          name: 'safe-vite-client-ws',
          transform(code, id) {
            if (id.endsWith('/dist/client/client.mjs')) {
              return code
                .replace(
                  'ws.send(JSON.stringify(data));',
                  'if (ws && ws.readyState === 1) ws.send(JSON.stringify(data));'
                )
                .replace(
                  'await wsTransport.connect(handlers);',
                  'if (importMetaUrl.hostname === "localhost" || importMetaUrl.hostname === "127.0.0.1") { await wsTransport.connect(handlers); }'
                )
                .replace(
                  'console.error(`[vite] failed to connect to websocket (${e}). `);\n\t\t\t\tthrow e;',
                  'return;'
                );
            }
          },
        },
      ],
      server: {
        middlewareMode: true,
        allowedHosts: true,
        ws: { server: httpServer },
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
        watch: process.env.DISABLE_HMR === 'true' ? null : {},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.all('/api/*', (_req, res) => {
      res.status(404).json({ error: 'API endpoint not found.' });
    });
    app.use(
      express.static(distPath, {
        setHeaders(res, filePath) {
          if (filePath.endsWith('sw.js') || filePath.endsWith('index.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          } else if (filePath.endsWith('manifest.webmanifest')) {
            res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
            res.setHeader('Cache-Control', 'no-cache');
          } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`ZENTRO AI server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start ZENTRO AI server:', err);
  process.exit(1);
});
