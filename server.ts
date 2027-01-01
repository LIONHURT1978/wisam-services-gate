import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import { initializeApp, getApps, getApp } from 'firebase-admin/app';
import { getAuth, type DecodedIdToken } from 'firebase-admin/auth';
import firebaseConfig from './firebase-applet-config.json' with { type: 'json' };

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Initialize Firebase Admin ONLY for ID token verification (zero IAM required)
const adminApp = getApps().length
  ? getApp()
  : initializeApp({
      projectId: firebaseConfig.projectId,
    });
const adminAuth = getAuth(adminApp);

// Initialize Gemini client (server-side only)
const geminiApiKey = process.env.GEMINI_API_KEY;
const ai = new GoogleGenAI({
  apiKey: geminiApiKey,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

// Basic security headers (never X-Frame-Options because preview runs inside iframe)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Generous limit for base64 OCR images/PDFs while preventing abuse
app.use(express.json({ limit: '12mb' }));

// Simple in-memory rate limiter per key
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(key);
  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= maxRequests) {
    return false;
  }
  entry.count += 1;
  return true;
}

// Periodically prune expired rate-limit entries
setInterval(() => {
  const now = Date.now();
  for (const [k, v] of rateLimitMap.entries()) {
    if (now > v.resetAt) rateLimitMap.delete(k);
  }
}, 5 * 60 * 1000).unref();

interface AuthRequest extends Request {
  user?: DecodedIdToken;
}

async function requireAuth(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'يرجى تسجيل الدخول للمتابعة (Missing authorization token).' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'رمز المصادقة فارغ.' });
    return;
  }
  try {
    req.user = await adminAuth.verifyIdToken(token);
    next();
  } catch (err) {
    console.error('Token verification failed:', err instanceof Error ? err.message : 'unknown');
    res.status(401).json({ error: 'انتهت صلاحية الجلسة، يرجى إعادة تسجيل الدخول.' });
  }
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'WISAM SERVICES' });
});

// Allowed AI tools & system prompts
const AI_TOOL_INSTRUCTIONS: Record<string, string> = {
  official_letter:
    'أنت خبير في صياغة الكتب والمخاطبات الرسمية المعتمدة في الدوائر الحكومية والشركات العراقية والعربية. اكتب كتاباً رسمياً متكاملاً بالهيكل الصحيح (البسملة أو الترويسة، العدد والتاريخ، إلى، الموضوع، نص الكتاب، التحية، التوقيع).',
  government_request:
    'أنت مستشار صياغة طلبات رسمية وحكومية في العراق. صغ طلباً حكومياً رسمياً واضحاً ومحترماً ومباشراً ومستعداً للطباعة والتقديم.',
  complaint:
    'أنت متخصص في صياغة الشكاوى والتظلمات القانونية والإدارية بأسلوب رسمي رصين وموثق بالوقائع والمطالب الواضحة.',
  admin_report:
    'أنت مدير عمليات ومستشار تقارير إدارية. اكتب تقريراً إدارياً احترافياً يتضمن الملخص التنفيذي، التفاصيل الرئيسية، النتائج، والتوصيات العملية.',
  research:
    'أنت باحث أكاديمي محترف. اكتب بحثاً منظماً يشمل المقدمة، المحاور الأساسية، التحليل، والخاتمة والمراجع المقترحة.',
  summarize:
    'أنت خبير تلخيص نصوص ومستندات. قدم ملخصاً دقيقاً وشاملاً ومنظماً في نقاط رئيسية دون إخلال بالمعنى الأصلي.',
  paraphrase:
    'أنت محرر لغوي محترف. أعد صياغة النص بأسلوب أوضح وأكثر احترافية وسلاسة مع الحفاظ الكامل على المعنى والمعلومات.',
  proofread:
    'أنت مدقق لغوي ونحوي محترف للغة العربية والإنجليزية. صحح جميع الأخطاء الإملائية والنحوية والأسلوبية ثم اعرض النص المصحح وقائمة موجزة بأبرز التصحيحات.',
  translate:
    'أنت مترجم معتمد محترف. ترجم النص بدقة لغوية وثقافية عالية بين العربية والإنجليزية أو اللغة المطلوبة دون ترجمة حرفية ركيكة.',
  cv_generator:
    'أنت مستشار موارد بشرية وتوظيف. أنشئ سيرة ذاتية احترافية منظمة جاهزة للتخصيص والتصدير (الملخص المهني، الخبرات، التعليم، المهارات، اللغات).',
  email:
    'أنت خبير مراسلات مهنية. اكتب رسالة بريد إلكتروني احترافية تتضمن عنوان الرسالة المقترح والتحية والمحتوى الواضح والخاتمة المهنية.',
  marketing_content:
    'أنت خبير تسويق رقمي وصناعة محتوى تجاري في العراق والشرق الأوسط. اكتب محتوى تسويقياً مقنعاً مع دعوة واضحة لاتخاذ إجراء.',
  facebook_post:
    'أنت كاتب محتوى سوشيال ميديا للسوق العراقي. اكتب منشوراً جذاباً ومناسباً لفيسبوك مع خطاف قوي وتنسيق مريح للقراءة ودعوة للتفاعل وهاشتاغات مناسبة.',
  project_ideas:
    'أنت مستشار ريادة أعمال ودراسات جدوى أولية في العراق. اقترح أفكار مشاريع واقعية ومربحة مع الفئة المستهدفة ورأس المال التقديري وأول خطوات التنفيذ.',
  data_analysis:
    'أنت محلل بيانات وأعمال. حلل النص أو البيانات المقدمة واستخرج الأنماط الرئيسية، المؤشرات، المخاطر، والتوصيات العملية بوضوح.',
  text_to_table:
    'أنت خبير تنظيم البيانات. حوّل النص غير المنظم إلى جدول Markdown واضح ومنظم مع أعمدة منطقية وصفوف دقيقة.',
  product_description:
    'أنت كاتب إعلانات تجارية متخصص في التجارة الإلكترونية. اكتب وصف منتج احترافياً وجذاباً يشمل العنوان، أبرز المزايا، المواصفات، ودعوة للشراء.',
};

const LENGTH_MAP: Record<string, string> = {
  short: 'اجعل النتيجة موجزة ومباشرة (نحو 120–200 كلمة).',
  medium: 'اجعل النتيجة متوسطة الطول ومتوازنة ومفيدة (نحو 300–500 كلمة).',
  long: 'اجعل النتيجة مفصلة وشاملة ومتكاملة (نحو 650–1000 كلمة).',
};

const TONE_MAP: Record<string, string> = {
  formal: 'استخدم نبرة رسمية معتمدة ومحترمة.',
  professional: 'استخدم نبرة مهنية عملية وواضحة.',
  persuasive: 'استخدم نبرة إقناعية وتسويقية جذابة.',
  friendly: 'استخدم نبرة ودية قريبة ومهذبة.',
  academic: 'استخدم نبرة أكاديمية موضوعية ودقيقة.',
};

// POST /api/ai/generate
app.post('/api/ai/generate', requireAuth, async (req: AuthRequest, res: Response) => {
  const uid = req.user!.uid;
  if (!checkRateLimit(`ai:${uid}`, 25, 60_000)) {
    res.status(429).json({ error: 'تم تجاوز الحد المؤقت للطلبات، يرجى المحاولة بعد دقيقة.' });
    return;
  }

  if (!geminiApiKey) {
    res.status(503).json({
      error: 'خدمة الذكاء الاصطناعي غير مهيأة حالياً. يرجى التحقق من إعداد مفتاح API في إعدادات المشروع.',
    });
    return;
  }

  const { toolId, prompt, language, length, tone, docType, targetLanguage } = req.body ?? {};
  if (typeof prompt !== 'string' || prompt.trim().length < 2 || prompt.length > 15000) {
    res.status(400).json({ error: 'يرجى إدخال نص صحيح (بين حرفين و15000 حرف).' });
    return;
  }

  const safeTool = typeof toolId === 'string' && AI_TOOL_INSTRUCTIONS[toolId] ? toolId : 'official_letter';
  const baseInstruction = AI_TOOL_INSTRUCTIONS[safeTool];
  const lengthHint = LENGTH_MAP[typeof length === 'string' ? length : 'medium'] || LENGTH_MAP.medium;
  const toneHint = TONE_MAP[typeof tone === 'string' ? tone : 'formal'] || TONE_MAP.formal;
  const langHint =
    language === 'en'
      ? 'Write the entire output in clear, natural, polished English.'
      : 'اكتب النتيجة كاملة باللغة العربية الفصحى السليمة والواضحة.';
  const extraType = typeof docType === 'string' && docType.trim() ? `نوع المستند: ${docType.trim().slice(0, 100)}.` : '';
  const extraTarget =
    safeTool === 'translate' && typeof targetLanguage === 'string' && targetLanguage.trim()
      ? `ترجم النص إلى اللغة: ${targetLanguage.trim().slice(0, 60)}.`
      : '';

  const systemInstruction = [baseInstruction, langHint, lengthHint, toneHint, extraType, extraTarget]
    .filter(Boolean)
    .join('\n');

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt.trim(),
      system_instruction: systemInstruction,
      store: false,
    });

    const outputText = interaction.output_text ?? '';
    if (!outputText) {
      res.status(502).json({ error: 'لم يتم إرجاع نص من خدمة الذكاء الاصطناعي، يرجى إعادة المحاولة.' });
      return;
    }

    res.json({
      text: outputText,
      model: 'gemini-helium',
      toolId: safeTool,
      generatedAt: new Date().toISOString(),
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'AI generation error';
    console.error('Gemini generate error:', msg);
    if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
      res.status(429).json({ error: 'تم بلوغ حد الاستخدام المؤقت لخدمة الذكاء الاصطناعي، يرجى المحاولة لاحقاً.' });
      return;
    }
    res.status(502).json({ error: 'تعذر إكمال طلب الذكاء الاصطناعي حالياً. يرجى المحاولة مجدداً.' });
  }
});

// POST /api/ai/ocr — Extract Arabic/English text from uploaded image or PDF page (base64)
app.post('/api/ai/ocr', requireAuth, async (req: AuthRequest, res: Response) => {
  const uid = req.user!.uid;
  if (!checkRateLimit(`ocr:${uid}`, 12, 60_000)) {
    res.status(429).json({ error: 'تم تجاوز الحد المؤقت لطلبات استخراج النصوص، يرجى المحاولة بعد دقيقة.' });
    return;
  }

  if (!geminiApiKey) {
    res.status(503).json({ error: 'خدمة الذكاء الاصطناعي غير مهيأة حالياً.' });
    return;
  }

  const { dataBase64, mimeType, language } = req.body ?? {};
  const allowedMimes = ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'application/pdf'];
  if (
    typeof dataBase64 !== 'string' ||
    dataBase64.length < 20 ||
    dataBase64.length > 10_000_000 ||
    typeof mimeType !== 'string' ||
    !allowedMimes.includes(mimeType)
  ) {
    res.status(400).json({ error: 'صيغة أو حجم الملف غير مدعوم. الصيغ المدعومة: PNG, JPG, WEBP, PDF.' });
    return;
  }

  const cleanBase64 = dataBase64.replace(/^data:[^;]+;base64,/, '');
  const promptText =
    language === 'en'
      ? 'Extract ALL visible text accurately from this document or image. Preserve paragraph breaks, tables, numbers, and headings cleanly. Return only the extracted text.'
      : 'استخرج جميع النصوص العربية والإنجليزية والأرقام والجداول الظاهرة في هذا المستند أو الصورة بدقة عالية جداً، مع الحفاظ على ترتيب الفقرات والعناوين. أعد النص المستخرج فقط بدون تعليقات إضافية.';

  try {
    const contentBlock =
      mimeType === 'application/pdf'
        ? { type: 'document' as const, mime_type: mimeType, data: cleanBase64 }
        : { type: 'image' as const, mime_type: mimeType, data: cleanBase64 };

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: [contentBlock, { type: 'text', text: promptText }],
      store: false,
    });

    res.json({
      text: interaction.output_text ?? '',
      extractedAt: new Date().toISOString(),
    });
  } catch (err: unknown) {
    console.error('Gemini OCR error:', err instanceof Error ? err.message : 'unknown');
    res.status(502).json({ error: 'تعذر استخراج النص من الملف. يرجى التأكد من وضوح الصورة أو المحاولة لاحقاً.' });
  }
});

// GET /api/currency/rates — Live currency rates with explicit date and source
app.get('/api/currency/rates', async (_req, res: Response) => {
  if (!checkRateLimit('currency:global', 60, 60_000)) {
    res.status(429).json({ error: 'Too many requests' });
    return;
  }
  try {
    const response = await fetch('https://open.er-api.com/v6/latest/USD', {
      signal: AbortSignal.timeout(7000),
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const data = (await response.json()) as {
      result?: string;
      time_last_update_utc?: string;
      rates?: Record<string, number>;
    };
    if (!data?.rates) {
      throw new Error('Malformed exchange rate response');
    }
    const wanted = ['USD', 'IQD', 'EUR', 'GBP', 'AED', 'SAR', 'TRY', 'JOD', 'KWD', 'EGP'];
    const filtered: Record<string, number> = {};
    for (const code of wanted) {
      if (typeof data.rates[code] === 'number') {
        filtered[code] = data.rates[code];
      }
    }
    res.json({
      base: 'USD',
      rates: filtered,
      source: 'ExchangeRate-API (open.er-api.com)',
      updatedAt: data.time_last_update_utc || new Date().toISOString(),
      isLive: true,
    });
  } catch (err) {
    console.error('Currency API fallback:', err instanceof Error ? err.message : 'unknown');
    res.status(503).json({
      error: 'تعذر جلب أسعار الصرف المباشرة حالياً. يرجى المحاولة لاحقاً أو إدخال سعر الصرف يدوياً (مثل سعر السوق الموازي أو الرسمي 1310 د.ع).',
      isLive: false,
    });
  }
});

async function startServer() {
  const port = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`WISAM SERVICES server running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
