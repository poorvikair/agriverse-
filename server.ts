import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '1mb' }));

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in server environment secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'AgriVerse API', timestamp: new Date().toISOString() });
});

app.post('/api/ai/recommend', async (req, res) => {
  try {
    const { cropType, soilType, farmSizeAcres, operation, season, budgetInr, catalogSummary } = req.body ?? {};
    const ai = getAiClient();

    const prompt = `You are an agricultural mechanization specialist for Indian farms.
Farmer Context:
- Crop: ${cropType || 'Paddy'}
- Soil Type: ${soilType || 'Clay Loam'}
- Farm Size: ${farmSizeAcres || 4} acres
- Planned Operation: ${operation || 'Land preparation'}
- Season: ${season || 'Kharif'}
- Target Budget: ₹${budgetInr || 8000}

Available Equipment Catalog (id | name | category | perAcreRate | hourlyRate | hp):
${Array.isArray(catalogSummary) ? catalogSummary.map((e: Record<string, unknown>) => `${e.id} | ${e.name} | ${e.category} | ₹${e.perAcreRate}/ac | ₹${e.hourlyRate}/hr | ${e.horsepower}HP`).join('\n') : 'Tractor, Rotavator, Drone Sprayer, Harvester'}

Select the top 3 best-matching equipment IDs from the catalog and explain why each fits the soil, crop, and budget, plus recommend the ideal pricing model (per_acre, hourly, or hybrid) and an operational tip.`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            recommendations: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  equipmentId: { type: Type.STRING },
                  matchReason: { type: Type.STRING },
                  recommendedPricingModel: { type: Type.STRING },
                  estimatedCostInr: { type: Type.NUMBER },
                  estimatedHours: { type: Type.NUMBER },
                },
              },
            },
            agronomySummary: { type: Type.STRING },
            soilTip: { type: Type.STRING },
          },
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim());
    res.json(parsed);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Recommendation request failed';
    res.status(500).json({ error: message });
  }
});

app.post('/api/ai/price-estimate', async (req, res) => {
  try {
    const { category, acres, distanceKm, cropType, terrainDifficulty, basePerAcreRate } = req.body ?? {};
    const ai = getAiClient();

    const prompt = `Estimate a fair, transparent local agricultural rental rate in INR for rural India.
Details:
- Machinery Category: ${category || 'Rotavator'}
- Land Area: ${acres || 3.5} acres
- Owner Distance: ${distanceKm || 6} km
- Crop / Stubble Condition: ${cropType || 'Paddy'}
- Terrain: ${terrainDifficulty || 'Levelled Irrigated'}
- Catalog Base Rate: ₹${basePerAcreRate || 1500}/acre

Return realistic fair market breakdown including per-acre rate range, transport fee, operator allowance, and seasonal demand insight.`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            fairRatePerAcre: { type: Type.NUMBER },
            minRatePerAcre: { type: Type.NUMBER },
            maxRatePerAcre: { type: Type.NUMBER },
            suggestedTransportCharge: { type: Type.NUMBER },
            demandLevel: { type: Type.STRING },
            rationale: { type: Type.STRING },
          },
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim());
    res.json(parsed);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Price estimation failed';
    res.status(500).json({ error: message });
  }
});

app.post('/api/ai/assistant', async (req, res) => {
  try {
    const { message, language, history, farmContext } = req.body ?? {};
    const ai = getAiClient();

    const langInstruction =
      language === 'kn'
        ? 'Respond primarily in natural, clear Kannada (ಕನ್ನಡ) script, keeping technical agricultural numbers and INR amounts easy to read.'
        : language === 'hi'
          ? 'Respond primarily in natural, clear Hindi (हिन्दी) Devanagari script, keeping technical agricultural numbers and INR amounts easy to read.'
          : 'Respond in clear, practical English tailored to farmers and machinery operators.';

    const systemInstruction = `You are the AgriVerse AI Farming Assistant.
${langInstruction}
You advise on agricultural machinery selection, crop soil preparation, drone/boom spraying conditions, per-acre vs hourly billing fairness, GPS field boundary mapping, and maintenance care.
Keep answers concise, practical, structured with clear steps, and never invent fake live prices not provided in context.
${farmContext ? `Current Farm Context: ${JSON.stringify(farmContext)}` : ''}`;

    const chat = ai.chats.create({
      model: 'gemini-4-hydrogen',
      config: {
        systemInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
      history: Array.isArray(history)
        ? history.slice(-8).map((m: { role: string; text: string }) => ({
            role: m.role === 'model' ? 'model' : 'user',
            parts: [{ text: String(m.text || '') }],
          }))
        : [],
    });

    const result = await chat.sendMessage({ message: String(message || 'Hello') });
    res.json({ reply: result.text ?? '' });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Assistant request failed';
    res.status(500).json({ error: message });
  }
});

app.post('/api/weather', async (req, res) => {
  try {
    const { lat = 12.5218, lng = 76.8951, operation = 'Spraying' } = req.body ?? {};
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(String(lat))}&longitude=${encodeURIComponent(String(lng))}&current=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,weather_code&daily=precipitation_probability_max,wind_speed_10m_max,temperature_2m_max&timezone=auto&forecast_days=3`;

    const weatherResp = await fetch(url, { signal: AbortSignal.timeout(4500) });
    if (!weatherResp.ok) {
      throw new Error(`Weather upstream returned ${weatherResp.status}`);
    }
    const data = (await weatherResp.json()) as {
      current?: {
        temperature_2m?: number;
        relative_humidity_2m?: number;
        precipitation?: number;
        wind_speed_10m?: number;
      };
      daily?: {
        time?: string[];
        precipitation_probability_max?: number[];
        wind_speed_10m_max?: number[];
        temperature_2m_max?: number[];
      };
    };

    const wind = data.current?.wind_speed_10m ?? 8;
    const rain = data.current?.precipitation ?? 0;
    const rainProb = data.daily?.precipitation_probability_max?.[0] ?? 15;
    const temp = data.current?.temperature_2m ?? 28;
    const humidity = data.current?.relative_humidity_2m ?? 62;

    const warnings: string[] = [];
    let suitable = true;

    if (operation.toLowerCase().includes('drone') || operation.toLowerCase().includes('spray')) {
      if (wind > 18) {
        suitable = false;
        warnings.push(`High wind speed (${wind.toFixed(1)} km/h) causes spray drift; delay drone or boom spraying.`);
      }
      if (rain > 0.2 || rainProb > 60) {
        suitable = false;
        warnings.push(`Rain risk (${rainProb}% probability) will wash out foliar sprays within 2 hours.`);
      }
    } else if (operation.toLowerCase().includes('harvest') || operation.toLowerCase().includes('thresh')) {
      if (rain > 0.5 || rainProb > 55) {
        suitable = false;
        warnings.push(`High moisture / rain risk (${rainProb}%) increases grain moisture and clogs combine sieves.`);
      }
    } else if (rain > 5) {
      suitable = false;
      warnings.push('Heavy rainfall creates waterlogged soil; heavy tractors risk soil compaction.');
    }

    res.json({
      source: 'open-meteo',
      suitable,
      temperatureC: temp,
      humidityPct: humidity,
      windSpeedKmh: wind,
      precipitationMm: rain,
      rainProbabilityPct: rainProb,
      warnings,
      daily: (data.daily?.time ?? []).map((date, idx) => ({
        date,
        maxTempC: data.daily?.temperature_2m_max?.[idx] ?? temp,
        rainProbPct: data.daily?.precipitation_probability_max?.[idx] ?? 10,
        maxWindKmh: data.daily?.wind_speed_10m_max?.[idx] ?? wind,
      })),
    });
  } catch (error) {
    res.status(502).json({
      error: error instanceof Error ? error.message : 'Unable to reach live weather service',
    });
  }
});

app.post('/api/payments/razorpay-order', (req, res) => {
  const { amountInr, bookingId, stage } = req.body ?? {};
  const amountPaise = Math.max(100, Math.round(Number(amountInr || 0) * 100));
  const mode = process.env.RAZORPAY_KEY_ID ? 'razorpay_live_test' : 'simulated_test_mode';

  res.json({
    orderId: `order_agri_${Date.now()}`,
    amountPaise,
    amountInr: amountPaise / 100,
    currency: 'INR',
    bookingId,
    stage: stage || 'final',
    mode,
    keyLabel: process.env.RAZORPAY_KEY_ID ? 'Configured Test Key' : 'AgriVerse Test Mode Gateway',
  });
});

app.post('/api/payments/verify', (req, res) => {
  const { orderId, method, amountInr } = req.body ?? {};
  res.json({
    verified: true,
    paymentId: `pay_agri_${Date.now()}`,
    orderId: orderId || `order_agri_${Date.now()}`,
    method: method || 'UPI / Test Mode',
    amountInr: Number(amountInr || 0),
    verifiedAt: new Date().toISOString(),
  });
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`AgriVerse server running on http://0.0.0.0:${port}`);
  });
}

startServer();
