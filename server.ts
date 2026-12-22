import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Shared Gemini client for multimodal analysis and creative writing
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

// Dedicated v1beta client for Gemini 3.8 TTS
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const ALLOWED_VOICES = new Set(['Charon', 'Kore', 'Zephyr', 'Fenrir', 'Puck']);

function getUpstreamErrorResponse(err: unknown, fallbackMessage: string) {
  const raw = err instanceof Error ? err.message : String(err);
  const statusMatch = raw.match(/\b(400|401|403|404|429|500|503)\b/);
  const statusCode = statusMatch ? Number(statusMatch[1]) : 500;

  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || statusCode === 403) {
    return {
      status: 403,
      message: 'API access could not be verified. Please check your Gemini API key in Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || statusCode === 429) {
    return {
      status: 429,
      message: 'Rate limit or quota reached. Please wait a moment and try again.',
    };
  }
  if (!process.env.GEMINI_API_KEY) {
    return {
      status: 500,
      message: 'GEMINI_API_KEY is not configured. Please add it in Settings > Secrets.',
    };
  }
  return {
    status: statusCode >= 400 && statusCode < 600 ? statusCode : 500,
    message: raw.length > 260 ? fallbackMessage : raw || fallbackMessage,
  };
}

function parseJsonSafe<T>(text: string): T | null {
  const trimmed = text.trim();
  if (!trimmed) return null;
  try {
    return JSON.parse(trimmed) as T;
  } catch {
    const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
    if (fenced) {
      try {
        return JSON.parse(fenced[1]) as T;
      } catch {
        return null;
      }
    }
    const start = trimmed.indexOf('{');
    const end = trimmed.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(trimmed.slice(start, end + 1)) as T;
      } catch {
        return null;
      }
    }
    return null;
  }
}

const app = express();
app.use(express.json({ limit: '20mb' }));

app.post('/api/gemini/analyze', async (req: Request, res: Response) => {
  try {
    const {
      imageBase64,
      mimeType,
      style = 'Literary',
      pov = 'Third person limited',
      anchoredPlaceName = '',
      userNotes = '',
    } = req.body ?? {};

    if (!imageBase64 || typeof imageBase64 !== 'string') {
      res.status(400).json({ error: 'Please upload an image before generating an opening.' });
      return;
    }

    const normalizedMime =
      typeof mimeType === 'string' && ALLOWED_MIME_TYPES.has(mimeType.toLowerCase())
        ? mimeType.toLowerCase() === 'image/jpg'
          ? 'image/jpeg'
          : mimeType.toLowerCase()
        : 'image/jpeg';

    const cleanNotes =
      typeof userNotes === 'string' ? userNotes.trim().slice(0, 300) : '';
    const cleanAnchor =
      typeof anchoredPlaceName === 'string' ? anchoredPlaceName.trim().slice(0, 140) : '';

    const promptLines = [
      'Study this photograph closely as a literary editor and novelist.',
      `Write an evocative, publication-grade opening paragraph for a story set inside this exact world.`,
      `Requested narrative style: ${String(style).slice(0, 40)}.`,
      `Requested point of view: ${String(pov).slice(0, 40)}.`,
    ];

    if (cleanAnchor) {
      promptLines.push(
        `Ground the atmosphere and subtle geographical texture near the real-world place: "${cleanAnchor}".`
      );
    }
    if (cleanNotes) {
      promptLines.push(`Optional writer's note to weave in naturally: "${cleanNotes}".`);
    }

    promptLines.push(
      'Return crisp, original literary prose (90 to 145 words) with concrete visual, tactile, and emotional resonance. Avoid clichés, purple prose, or generic opening lines.'
    );
    promptLines.push(
      'For settingSearchQuery, provide a concise descriptive search phrase (4 to 7 words) to look up similar real-world locations on Google Maps (for example "historic coastal stone lighthouse cliff" or "narrow wooden lantern alley Kyoto").'
    );

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'You are an acclaimed fiction ghostwriter and visual scene analyst. Respond strictly with valid JSON matching the requested schema.',
      input: [
        {
          type: 'image',
          mime_type: normalizedMime,
          data: imageBase64,
        },
        {
          type: 'text',
          text: promptLines.join('\n'),
        },
      ],
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            title: {
              type: 'string',
              description: 'A refined, evocative 2 to 5 word working title for the story.',
            },
            mood: {
              type: 'string',
              description: 'Two or three concise mood words separated by commas.',
            },
            lighting: {
              type: 'string',
              description: 'One short phrase describing the light quality, time of day, and color mood.',
            },
            atmosphereSummary: {
              type: 'string',
              description: 'One or two thoughtful sentences analyzing the scene mood and emotional subtext.',
            },
            sensoryCues: {
              type: 'array',
              items: { type: 'string' },
              description: 'Three concise sensory observations grounded in the image (sound, scent, texture or temperature).',
            },
            openingParagraph: {
              type: 'string',
              description: 'A single rich opening paragraph (90 to 145 words) set inside this world.',
            },
            narrationDirection: {
              type: 'string',
              description: 'Brief vocal direction for an expressive narrator matching this mood (pace, warmth, tone).',
            },
            suggestedVoice: {
              type: 'string',
              enum: ['Charon', 'Kore', 'Zephyr', 'Fenrir', 'Puck'],
              description: 'Best narrator voice match for this scene.',
            },
            settingSearchQuery: {
              type: 'string',
              description: 'Descriptive 4 to 7 word search phrase for finding similar real-world places on Google Maps.',
            },
          },
          required: [
            'title',
            'mood',
            'lighting',
            'atmosphereSummary',
            'sensoryCues',
            'openingParagraph',
            'narrationDirection',
            'suggestedVoice',
            'settingSearchQuery',
          ],
        },
      },
      store: false,
    });

    const parsed = parseJsonSafe<Record<string, unknown>>(interaction.output_text ?? '');
    if (!parsed || typeof parsed.openingParagraph !== 'string') {
      res.status(502).json({
        error: 'The story draft could not be parsed cleanly. Please try generating again.',
      });
      return;
    }

    const suggestedVoice =
      typeof parsed.suggestedVoice === 'string' && ALLOWED_VOICES.has(parsed.suggestedVoice)
        ? parsed.suggestedVoice
        : 'Charon';

    const sensoryCues = Array.isArray(parsed.sensoryCues)
      ? parsed.sensoryCues.filter((c): c is string => typeof c === 'string').slice(0, 4)
      : [];

    res.json({
      title: typeof parsed.title === 'string' ? parsed.title.trim() : 'Untitled Opening',
      mood: typeof parsed.mood === 'string' ? parsed.mood.trim() : 'Quiet, atmospheric',
      lighting: typeof parsed.lighting === 'string' ? parsed.lighting.trim() : 'Soft natural light',
      atmosphereSummary:
        typeof parsed.atmosphereSummary === 'string' ? parsed.atmosphereSummary.trim() : '',
      sensoryCues,
      openingParagraph: parsed.openingParagraph.trim(),
      narrationDirection:
        typeof parsed.narrationDirection === 'string'
          ? parsed.narrationDirection.trim()
          : 'Measured, expressive literary storyteller',
      suggestedVoice,
      settingSearchQuery:
        typeof parsed.settingSearchQuery === 'string' && parsed.settingSearchQuery.trim()
          ? parsed.settingSearchQuery.trim()
          : 'historic scenic landmark',
    });
  } catch (err) {
    console.error('Analyze error:', err);
    const { status, message } = getUpstreamErrorResponse(
      err,
      'Failed to analyze the scene. Please try again.'
    );
    res.status(status).json({ error: message });
  }
});

app.post('/api/gemini/continue', async (req: Request, res: Response) => {
  try {
    const {
      currentStory,
      title = '',
      mood = '',
      style = 'Literary',
      pov = 'Third person limited',
      anchoredPlaceName = '',
    } = req.body ?? {};

    if (!currentStory || typeof currentStory !== 'string' || !currentStory.trim()) {
      res.status(400).json({ error: 'Generate or write an opening paragraph first.' });
      return;
    }

    const prompt = [
      `Story title: "${String(title).slice(0, 120)}"`,
      `Mood: ${String(mood).slice(0, 100)}`,
      `Style: ${String(style).slice(0, 40)} | Point of view: ${String(pov).slice(0, 40)}`,
      anchoredPlaceName
        ? `Anchored real-world setting inspiration: ${String(anchoredPlaceName).slice(0, 120)}`
        : '',
      '',
      'Existing prose:',
      currentStory.trim().slice(0, 4500),
      '',
      'Write ONLY the very next paragraph (75 to 125 words) seamlessly continuing the momentum, voice, and subtle tension of the opening. Do not include a heading, quote marks around the paragraph, or commentary.',
    ]
      .filter(Boolean)
      .join('\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'You are an acclaimed fiction novelist continuing a literary draft in seamless voice and cadence. Output only the next paragraph.',
      input: prompt,
      store: false,
    });

    const nextParagraph = (interaction.output_text ?? '').trim();
    if (!nextParagraph) {
      res.status(502).json({ error: 'Could not generate a continuation paragraph. Please try again.' });
      return;
    }

    res.json({ nextParagraph });
  } catch (err) {
    console.error('Continue error:', err);
    const { status, message } = getUpstreamErrorResponse(
      err,
      'Failed to continue the story. Please try again.'
    );
    res.status(status).json({ error: message });
  }
});

app.post('/api/gemini/narrate', async (req: Request, res: Response) => {
  try {
    const { text, voice = 'Charon', direction = '' } = req.body ?? {};

    if (!text || typeof text !== 'string' || !text.trim()) {
      res.status(400).json({ error: 'There is no story text to read aloud yet.' });
      return;
    }

    const cleanText = text.trim().slice(0, 3200);
    const selectedVoice =
      typeof voice === 'string' && ALLOWED_VOICES.has(voice) ? voice : 'Charon';
    const styleDirection =
      typeof direction === 'string' && direction.trim()
        ? direction.trim().slice(0, 220)
        : 'Expressive, measured literary audiobook narrator with natural pacing and warmth';

    const interaction = await audioAi.interactions.create({
      model: 'gemini-3.8-flash-lite-tts',
      input: [
        {
          type: 'text',
          text: cleanText,
          annotations: [
            {
              type: 'speech_metadata',
              style: styleDirection,
            },
          ],
        },
      ],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [
          {
            language: 'en-US',
            voice: selectedVoice,
          },
        ],
      },
      store: false,
    });

    const audio = interaction.output_audio;
    if (!audio?.data) {
      res.status(502).json({
        error: 'The narration service returned no audio data. Please try again.',
      });
      return;
    }

    res.json({
      audioBase64: audio.data,
      mimeType: audio.mime_type || 'audio/wav',
      voice: selectedVoice,
    });
  } catch (err) {
    console.error('Narrate error:', err);
    const { status, message } = getUpstreamErrorResponse(
      err,
      'Failed to synthesize narration audio. Please try again.'
    );
    res.status(status).json({ error: message });
  }
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Folio studio running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server failed to start:', err);
  process.exit(1);
});
