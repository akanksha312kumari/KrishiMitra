const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFile } = require('child_process');
const ruleEngine = require('../engine/ruleEngine');
const { matchSpeechIntent, KEYWORD_MAP } = require('../engine/nlpMatcher');
const { DiseasePest, CropRecommendation, Irrigation, Fertilizer, WeatherAdvisory } = require('../models/Knowledge');
const { getIsConnected } = require('../config/db');

// Supported Regional Languages list
const SUPPORTED_LANGUAGES = [
  { code: 'en', name: 'English', nativeName: 'English', locale: 'en-US' },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা', locale: 'bn-IN' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिंदी', locale: 'hi-IN' },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी', locale: 'mr-IN' },
  { code: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', locale: 'pa-IN' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', locale: 'ta-IN' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', locale: 'te-IN' }
];

// Location to Regional Language Mapping
function detectLanguageFromCoords(lat, lon) {
  if (!lat || !lon) return 'bn'; // Default regional suggestion for local area or fallback

  // Rough bounding boxes for Indian States
  // West Bengal: Lat 21.5-27.2, Lon 85.8-89.9
  if (lat >= 21.5 && lat <= 27.5 && lon >= 85.5 && lon <= 90.0) return 'bn';
  // Maharashtra: Lat 15.6-22.0, Lon 72.6-80.9
  if (lat >= 15.6 && lat <= 22.0 && lon >= 72.6 && lon <= 80.9) return 'mr';
  // Punjab: Lat 29.5-32.5, Lon 73.8-76.9
  if (lat >= 29.5 && lat <= 32.5 && lon >= 73.8 && lon <= 76.9) return 'pa';
  // Tamil Nadu: Lat 8.0-13.5, Lon 76.2-80.3
  if (lat >= 8.0 && lat <= 13.5 && lon >= 76.2 && lon <= 80.3) return 'ta';
  // Andhra / Telangana: Lat 12.6-19.9, Lon 76.7-84.7
  if (lat >= 12.6 && lat <= 19.9 && lon >= 76.7 && lon <= 84.7) return 'te';
  // Hindi Belt (UP, MP, Bihar, Delhi, Rajasthan, Haryana)
  if (lat >= 20.0 && lat <= 30.5 && lon >= 74.0 && lon <= 88.0) return 'hi';

  return 'bn';
}

// GET /api/languages
router.get('/languages', (req, res) => {
  res.json({ languages: SUPPORTED_LANGUAGES });
});

// POST /api/location/language
router.post('/location/language', (req, res) => {
  const { latitude, longitude, state } = req.body || {};
  let lang = 'en';

  if (state) {
    const s = state.toLowerCase();
    if (s.includes('bengal') || s.includes('west bengal') || s.includes('kolkata') || s.includes('tripura')) lang = 'bn';
    else if (s.includes('maharashtra') || s.includes('mumbai') || s.includes('pune')) lang = 'mr';
    else if (s.includes('punjab') || s.includes('ludhiana')) lang = 'pa';
    else if (s.includes('tamil') || s.includes('chennai')) lang = 'ta';
    else if (s.includes('andhra') || s.includes('telangana') || s.includes('hyderabad')) lang = 'te';
    else if (s.includes('pradesh') || s.includes('bihar') || s.includes('delhi') || s.includes('rajasthan')) lang = 'hi';
  } else if (latitude && longitude) {
    lang = detectLanguageFromCoords(parseFloat(latitude), parseFloat(longitude));
  } else {
    lang = 'bn'; // Regional default
  }

  const langInfo = SUPPORTED_LANGUAGES.find(l => l.code === lang) || SUPPORTED_LANGUAGES[1];
  res.json({
    suggestedLanguage: lang,
    languageDetails: langInfo,
    detectedState: state || 'Detected Region'
  });
});

// POST /api/decision/start
router.post('/decision/start', async (req, res) => {
  try {
    const lang = req.body.lang || 'en';
    const result = await ruleEngine.startSession(lang);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/decision/next
router.post('/decision/next', async (req, res) => {
  try {
    const { selectedOptionId, sessionState, lang } = req.body || {};
    const result = await ruleEngine.processNextStep({
      selectedOptionId,
      sessionState: sessionState || {},
      lang: lang || 'en'
    });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/chat (Backward compatibility endpoint for legacy frontend calls)
router.post('/chat', async (req, res) => {
  try {
    const { message, session_state, lang } = req.body || {};
    const result = await ruleEngine.processNextStep({
      selectedOptionId: message,
      sessionState: session_state || {},
      lang: lang || 'en'
    });

    // Format for chat response structure
    res.json({
      response: result.question,
      options: result.options.map(o => ({ label: o.text, value: o.optionId })),
      session_state: result.sessionState,
      isAdvisoryNode: result.isAdvisoryNode,
      advisoryData: result.advisoryData
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/crops
router.get('/crops', async (req, res) => {
  try {
    const crops = [
      { key: 'Paddy', name: 'Paddy (Rice)', season: 'Kharif' },
      { key: 'Wheat', name: 'Wheat', season: 'Rabi' },
      { key: 'Potato', name: 'Potato', season: 'Rabi' },
      { key: 'Mustard', name: 'Mustard', season: 'Rabi' },
      { key: 'Vegetables', name: 'Vegetables (Tomato/Brinjal/Chilli)', season: 'All' }
    ];
    res.json({ crops });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/advisory
router.get('/advisory', async (req, res) => {
  try {
    const { category, key, soil, season, lang = 'en' } = req.query;
    const sessionState = { category, diseaseKey: key, cropKey: key, weatherKey: key, soilType: soil, season };
    const dummyNode = { category };
    const advisory = await ruleEngine.buildAdvisory(dummyNode, sessionState, lang);
    res.json({ advisory });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/voice/process - Multilingual Speech-to-Text & Translation Intent Processor
router.post('/voice/process', async (req, res) => {
  try {
    const { text, currentOptions = [], lang = 'en', sessionState = {}, autoAdvance = false } = req.body || {};
    if (!text || typeof text !== 'string') {
      return res.status(400).json({ error: 'Text input is required' });
    }

    const match = matchSpeechIntent(text, currentOptions, lang);

    if (!match) {
      return res.json({
        success: false,
        originalText: text,
        message: 'Could not confidently match spoken text to available options.',
        suggestions: currentOptions.map(o => o.text)
      });
    }

    let nextStepData = null;
    if (autoAdvance) {
      nextStepData = await ruleEngine.processNextStep({
        selectedOptionId: match.matchedOptionId,
        sessionState,
        lang
      });
    }

    res.json({
      success: true,
      originalText: text,
      matchedOptionId: match.matchedOptionId,
      matchedOptionText: match.matchedText,
      confidence: match.confidence,
      matchType: match.matchType,
      nextStepData
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/voice/transcribe - Server-side STT transcription fallback for recorded audio
router.post('/voice/transcribe', async (req, res) => {
  try {
    const { audioBase64, lang = 'bn-IN' } = req.body || {};
    if (!audioBase64) {
      return res.status(400).json({ success: false, error: 'No audio data provided' });
    }

    const base64Data = audioBase64.replace(/^data:audio\/\w+;base64,/, '');
    const audioBuffer = Buffer.from(base64Data, 'base64');

    const tempFile = path.join(os.tmpdir(), `speech_${Date.now()}_${Math.random().toString(36).substring(7)}.wav`);
    fs.writeFileSync(tempFile, audioBuffer);

    const scriptPath = path.join(__dirname, '..', 'engine', 'stt_transcribe.py');

    execFile('python', [scriptPath, tempFile, lang], { timeout: 15000 }, (err, stdout, stderr) => {
      try { if (fs.existsSync(tempFile)) fs.unlinkSync(tempFile); } catch (e) {}

      if (err) {
        console.warn('STT python exec error:', err.message);
        return res.json({ success: false, error: err.message });
      }

      try {
        const result = JSON.parse(stdout.trim());
        res.json(result);
      } catch (e) {
        res.json({ success: false, error: 'Could not parse transcription output', raw: stdout });
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// In-memory TTS audio cache for instant playback
const ttsCache = new Map();

// Helper to split text into chunks suitable for Google TTS (max ~180 chars)
function splitTextForTTS(text, maxLength = 180) {
  const sentences = text.match(/[^.!?।\n]+[.!?।\n]+|[^.!?।\n]+$/g) || [text];
  const chunks = [];
  let current = "";

  for (const s of sentences) {
    const trimmed = s.trim();
    if (!trimmed) continue;
    if ((current + " " + trimmed).trim().length <= maxLength) {
      current = (current + " " + trimmed).trim();
    } else {
      if (current) chunks.push(current);
      if (trimmed.length > maxLength) {
        // Break long sentence by comma or words
        const words = trimmed.split(/\s+/);
        let sub = "";
        for (const w of words) {
          if ((sub + " " + w).trim().length <= maxLength) {
            sub = (sub + " " + w).trim();
          } else {
            if (sub) chunks.push(sub);
            sub = w;
          }
        }
        if (sub) current = sub;
        else current = "";
      } else {
        current = trimmed;
      }
    }
  }
  if (current) chunks.push(current);
  return chunks.length > 0 ? chunks : [text.substring(0, maxLength)];
}

// GET /api/tts - High-Quality Regional Text-to-Speech Audio Stream (Bengali, Hindi, English, etc.)
router.get('/tts', async (req, res) => {
  try {
    const rawText = (req.query.text || '').trim();
    let lang = (req.query.lang || 'bn').toLowerCase();

    // Map common locales to Google TTS lang codes
    if (lang.includes('bn') || lang.includes('bengali')) lang = 'bn';
    else if (lang.includes('hi') || lang.includes('hindi')) lang = 'hi';
    else if (lang.includes('mr') || lang.includes('marathi')) lang = 'mr';
    else if (lang.includes('pa') || lang.includes('punjabi')) lang = 'pa';
    else if (lang.includes('ta') || lang.includes('tamil')) lang = 'ta';
    else if (lang.includes('te') || lang.includes('telugu')) lang = 'te';
    else if (lang.includes('en')) lang = 'en';

    if (!rawText) {
      return res.status(400).send('Text parameter is required');
    }

    // Clean text: strip emojis, markdown symbols, and multiple spaces
    const cleanText = rawText
      .replace(/[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu, '')
      .replace(/[*_#~`]/g, '')
      .replace(/\s+/g, ' ')
      .trim();

    if (!cleanText) {
      return res.status(400).send('Text is empty after cleaning');
    }

    const cacheKey = `${lang}:${cleanText}`;
    if (ttsCache.has(cacheKey)) {
      const cached = ttsCache.get(cacheKey);
      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      return res.send(cached);
    }

    // Split text into chunks of <= 180 chars
    const chunks = splitTextForTTS(cleanText, 180);
    const audioBuffers = [];

    for (const chunk of chunks) {
      const chunkKey = `${lang}:${chunk}`;
      if (ttsCache.has(chunkKey)) {
        audioBuffers.push(ttsCache.get(chunkKey));
        continue;
      }

      const ttsUrl = `https://translate.google.com/translate_tts?ie=UTF-8&tl=${encodeURIComponent(lang)}&client=tw-ob&q=${encodeURIComponent(chunk)}`;
      const response = await fetch(ttsUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
      });

      if (!response.ok) {
        throw new Error(`TTS upstream error: ${response.status}`);
      }

      const buf = Buffer.from(await response.arrayBuffer());
      ttsCache.set(chunkKey, buf);
      audioBuffers.push(buf);
    }

    const finalBuffer = Buffer.concat(audioBuffers);
    ttsCache.set(cacheKey, finalBuffer);

    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(finalBuffer);
  } catch (err) {
    console.error('[TTS Error]', err.message);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/reset
router.post('/reset', (req, res) => {
  res.json({
    status: 'reset',
    sessionState: { currentNodeId: 'start', stepHistory: ['start'] }
  });
});

module.exports = router;
