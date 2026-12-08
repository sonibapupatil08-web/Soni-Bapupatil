import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-4-hydrogen';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY is not configured on the server. Add it in Settings > Secrets.');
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

function handleGeminiError(res: express.Response, err: unknown) {
  const message = err instanceof Error ? err.message : 'Unexpected AI service error';
  const status = message.includes('GEMINI_API_KEY') ? 503 : 500;
  console.error('[MarketMate AI Server Error]:', message);
  res.status(status).json({ error: message });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'MarketMate AI' });
  });

  app.post('/api/ai/content', async (req, res) => {
    try {
      const { profile, product, channel, goal, offerAngle, extraContext } = req.body ?? {};
      if (!profile?.businessName || !product?.name || !channel) {
        res.status(400).json({ error: 'Business profile, product, and channel are required.' });
        return;
      }

      const ai = getGeminiClient();
      const prompt = [
        `Create ready-to-publish digital marketing copy for a small local business.`,
        `Business: ${profile.businessName} (${profile.category}) in ${profile.location} (${profile.neighborhood || 'local area'}).`,
        `Brand Tone: ${profile.brandTone}.`,
        `Product/Service: ${product.name} ($${Number(product.price).toFixed(2)}) — ${product.description}. Target category: ${product.targetCategory}.`,
        `Channel: ${channel}.`,
        `Campaign Goal: ${goal || profile.primaryGoal}.`,
        `Promotional Angle: ${offerAngle || 'Standard spotlight without deep discounting'}.`,
        extraContext ? `Additional Owner Notes: ${extraContext}` : '',
        `Write authentic, human-sounding copy tailored specifically to ${channel}. Avoid generic hype words.`,
      ]
        .filter(Boolean)
        .join('\n');

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction:
            'You are MarketMate AI, a practical marketing strategist for independent local shops, cafés, and small businesses. Output concise, authentic, conversion-focused copy in valid JSON.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              hook: { type: Type.STRING, description: 'Scroll-stopping opening line under 14 words.' },
              caption: { type: Type.STRING, description: 'Full post body tailored to the channel.' },
              callToAction: { type: Type.STRING, description: 'Clear single action for local customers.' },
              hashtags: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '4 to 6 relevant local & product hashtags without spaces.',
              },
              visualIdea: {
                type: Type.STRING,
                description: 'Practical smartphone photo or short video framing tip for the shop owner.',
              },
              bestTimeToPost: { type: Type.STRING, description: 'Recommended day/time window.' },
              offerCopy: {
                type: Type.STRING,
                description: 'Short promotional line or coupon callout ready to paste.',
              },
            },
            required: ['hook', 'caption', 'callToAction', 'hashtags', 'visualIdea', 'bestTimeToPost', 'offerCopy'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (err) {
      handleGeminiError(res, err);
    }
  });

  app.post('/api/ai/offers', async (req, res) => {
    try {
      const { profile, products, focusProduct, goal } = req.body ?? {};
      if (!profile?.businessName) {
        res.status(400).json({ error: 'Business profile is required.' });
        return;
      }

      const ai = getGeminiClient();
      const catalogSummary = Array.isArray(products)
        ? products.map((p: { name: string; price: number; targetCategory: string }) => `${p.name} ($${p.price}, ${p.targetCategory})`).join('; ')
        : '';

      const prompt = [
        `Design 3 high-margin promotional offers or bundle discounts for ${profile.businessName} (${profile.category}) in ${profile.location}.`,
        `Brand Tone: ${profile.brandTone}.`,
        `Primary Objective: ${goal || profile.primaryGoal}.`,
        focusProduct ? `Featured Item: ${focusProduct.name} ($${focusProduct.price}) — ${focusProduct.description}` : '',
        catalogSummary ? `Full Catalog: ${catalogSummary}` : '',
        `Focus on smart small-business bundles, off-peak traffic boosters, and loyalty rewards that protect profit margins.`,
      ]
        .filter(Boolean)
        .join('\n');

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction:
            'You are a small-business retail & hospitality pricing strategist. Recommend practical promotional offers that grow foot traffic and average order value without eroding margins.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                discountType: { type: Type.STRING, description: 'e.g., Bundle, Off-Peak Perk, Loyalty Reward, First-Visit Offer' },
                title: { type: Type.STRING, description: 'Short offer title' },
                headline: { type: Type.STRING, description: 'Customer-facing signage/post headline' },
                mechanics: { type: Type.STRING, description: 'Exact offer rules and qualifying conditions' },
                targetSegment: { type: Type.STRING, description: 'Which local audience this targets' },
                marginProtectionTip: { type: Type.STRING, description: 'How this preserves profit margin' },
                promoCode: { type: Type.STRING, description: 'Short memorable code like MORNING15' },
              },
              required: ['discountType', 'title', 'headline', 'mechanics', 'targetSegment', 'marginProtectionTip', 'promoCode'],
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '[]').trim());
      res.json({ offers: parsed });
    } catch (err) {
      handleGeminiError(res, err);
    }
  });

  app.post('/api/ai/segments', async (req, res) => {
    try {
      const { profile, products } = req.body ?? {};
      if (!profile?.businessName) {
        res.status(400).json({ error: 'Business profile is required.' });
        return;
      }

      const ai = getGeminiClient();
      const productList = Array.isArray(products)
        ? products.map((p: { name: string; price: number; description: string }) => `${p.name} ($${p.price}): ${p.description}`).join('\n')
        : '';

      const prompt = [
        `Identify 3 distinct, realistic local customer segments for ${profile.businessName} (${profile.category}) located in ${profile.location} (${profile.neighborhood || 'neighborhood'}).`,
        `Brand Tone: ${profile.brandTone}. Primary Goal: ${profile.primaryGoal}.`,
        `Products/Services:\n${productList}`,
        `Estimate realistic percentage share across these segments and pair each with the best digital channels and offer.`,
      ].join('\n');

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction:
            'You are a local consumer insights strategist helping small businesses understand their best buyer personas.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                ageRange: { type: Type.STRING },
                habits: { type: Type.STRING, description: 'Buying routines and local behavior' },
                painPoints: { type: Type.STRING, description: 'What motivates or blocks their purchase' },
                preferredChannels: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: 'Pick from: Instagram, Facebook Local, Google Business, Email Newsletter, WhatsApp Broadcast',
                },
                recommendedOffer: { type: Type.STRING },
                estimatedSharePct: { type: Type.INTEGER },
              },
              required: ['name', 'ageRange', 'habits', 'painPoints', 'preferredChannels', 'recommendedOffer', 'estimatedSharePct'],
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '[]').trim());
      res.json({ segments: parsed });
    } catch (err) {
      handleGeminiError(res, err);
    }
  });

  app.post('/api/ai/campaigns', async (req, res) => {
    try {
      const { profile, product, segment, budget, durationDays } = req.body ?? {};
      if (!profile?.businessName || !product?.name) {
        res.status(400).json({ error: 'Business profile and target product are required.' });
        return;
      }

      const ai = getGeminiClient();
      const prompt = [
        `Build an actionable ${durationDays || 14}-day local marketing campaign plan for ${profile.businessName} (${profile.category}) in ${profile.location}.`,
        `Featured Product/Service: ${product.name} ($${product.price}) — ${product.description}.`,
        segment ? `Target Customer Segment: ${segment.name} (${segment.habits}).` : '',
        `Budget: $${Number(budget || 75)}. Brand Tone: ${profile.brandTone}.`,
        `Provide a crisp title, single-sentence objective, best channel from [Instagram, Facebook Local, Google Business, Email Newsletter, WhatsApp Broadcast], promotional hook, and a step-by-step schedule summary.`,
      ]
        .filter(Boolean)
        .join('\n');

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction:
            'You are a practical campaign planner for local businesses with modest budgets. Return realistic, high-ROI action plans.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              objective: { type: Type.STRING },
              channel: { type: Type.STRING, description: 'One of: Instagram, Facebook Local, Google Business, Email Newsletter, WhatsApp Broadcast' },
              promoHook: { type: Type.STRING },
              scheduleSummary: { type: Type.STRING, description: 'Week-by-week posting & promotion cadence' },
            },
            required: ['title', 'objective', 'channel', 'promoHook', 'scheduleSummary'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (err) {
      handleGeminiError(res, err);
    }
  });

  app.post('/api/ai/optimize', async (req, res) => {
    try {
      const { profile, campaigns, products } = req.body ?? {};
      if (!profile?.businessName || !Array.isArray(campaigns)) {
        res.status(400).json({ error: 'Business profile and campaigns data are required.' });
        return;
      }

      const ai = getGeminiClient();
      const campaignLines = campaigns
        .map(
          (c: {
            title: string;
            channel: string;
            status: string;
            budget: number;
            impressions: number;
            clicks: number;
            engagements: number;
            conversions: number;
            revenueGenerated: number;
          }) => {
            const ctr = c.impressions > 0 ? ((c.clicks / c.impressions) * 100).toFixed(2) : '0.00';
            const roi = c.budget > 0 ? (((c.revenueGenerated - c.budget) / c.budget) * 100).toFixed(0) : '0';
            return `- ${c.title} [${c.channel}, ${c.status}]: $${c.budget} spend, ${c.impressions} impr, ${c.clicks} clicks (${ctr}% CTR), ${c.conversions} conv, $${c.revenueGenerated} rev (${roi}% ROI)`;
          }
        )
        .join('\n');

      const productNames = Array.isArray(products)
        ? products.map((p: { name: string; price: number }) => `${p.name} ($${p.price})`).join(', ')
        : '';

      const prompt = [
        `Analyze marketing performance for ${profile.businessName} (${profile.category}, ${profile.location}).`,
        `Business Goal: ${profile.primaryGoal}.`,
        productNames ? `Catalog: ${productNames}.` : '',
        `Campaign Performance:\n${campaignLines}`,
        `Identify 3 concrete, data-backed optimization recommendations referencing actual numbers from above, plus a ready-to-launch follow-up campaign title and channel for each.`,
      ]
        .filter(Boolean)
        .join('\n');

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction:
            'You are a performance marketing analyst for small businesses. Ground every recommendation in the observed campaign numbers.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                priority: { type: Type.STRING, description: 'High, Medium, or Low' },
                focusArea: { type: Type.STRING },
                finding: { type: Type.STRING },
                recommendedAction: { type: Type.STRING },
                expectedImpact: { type: Type.STRING },
                suggestedCampaignTitle: { type: Type.STRING },
                suggestedChannel: {
                  type: Type.STRING,
                  description: 'One of: Instagram, Facebook Local, Google Business, Email Newsletter, WhatsApp Broadcast',
                },
              },
              required: [
                'priority',
                'focusArea',
                'finding',
                'recommendedAction',
                'expectedImpact',
                'suggestedCampaignTitle',
                'suggestedChannel',
              ],
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '[]').trim());
      res.json({ insights: parsed });
    } catch (err) {
      handleGeminiError(res, err);
    }
  });

  if (process.env.NODE_ENV !== 'production') {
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
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MarketMate AI server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
