# 🌱 KrishiMitra (কৃষি মিত্র)

> **Rule-Based Q&A Decision Tree Advisory System for Indian Farmers**  
> Multilingual voice-enabled agricultural chatbot — Bengali · Hindi · English · Marathi · Punjabi · Tamil · Telugu

---

## ✨ Features

| Feature | Details |
|---|---|
| 🌳 **Decision Tree** | 4-step guided advisory: Category → Crop/Soil → Symptom/Season → Verified Advisory |
| 🗣️ **Voice Input (STT)** | Browser `SpeechRecognition` (matched to active UI language) + Python server-side fallback (`stt_transcribe.py`) |
| 🔊 **Voice Output (TTS)** | Regional TTS via `/api/tts` (with browser `SpeechSynthesis` fallback), question/advisory audio, and per-option `🔊` speaker buttons |
| 🌐 **7 Languages** | Full UI, questions, options, and advisories localized in `bn`, `hi`, `en`, `mr`, `pa`, `ta`, `te` |
| 🧠 **3-Layer NLP Matching** | Direct/keyword map → Fuzzy similarity → Server-side NLP for voice option matching |
| 🌾 **Crop Recommendations** | Soil × Season matrix (Clay, Sandy, Loamy, Alluvial × Kharif, Rabi, Zaid) |
| 🐛 **Disease & Pest Advisory** | Yellowing leaves, paddy blast, stem borer, aphids, late blight, root rot, whitefly & more |
| 💧 **Irrigation & Fertilizer** | Crop-specific schedules, NPK ratios, organic alternatives & water-saving practices |
| 📍 **Auto Location** | Geolocation-based regional language suggestion |
| 🗄️ **MongoDB Backend** | 39 decision nodes + 34 verified advisory entries auto-seeded on startup (with offline JSON fallback) |

---

## 🏗️ Tech Stack

```
Frontend  : HTML5 · CSS3 · Vanilla JavaScript
Backend   : Node.js · Express.js
Database  : MongoDB (Mongoose ODM)
Python    : SpeechRecognition (server-side STT fallback)
TTS       : Google Translate TTS (proxied & cached via /api/tts) + Web SpeechSynthesis fallback
NLP       : Custom multilingual keyword map + fuzzy similarity + server matcher
```

---

## 📁 Project Structure

```
KrishiMitra/
├── server.js                        # Express entry point
├── package.json
├── .env.example                     # Environment variable template
│
├── config/
│   └── db.js                        # MongoDB connection
│
├── engine/
│   ├── ruleEngine.js                # Decision tree logic + 7-language advisory builder
│   ├── nlpMatcher.js                # Server-side NLP keyword matcher
│   └── stt_transcribe.py            # Python STT fallback (SpeechRecognition)
│
├── models/
│   ├── DecisionNode.js              # Mongoose schema: decision tree nodes
│   └── Knowledge.js                 # Mongoose schema: advisory knowledge base
│
├── routes/
│   └── api.js                       # REST API routes (/api/decision/*, /api/tts, /api/voice/*, etc.)
│
├── seed/
│   └── seedDatabase.js              # Auto-seeds MongoDB with 7-language nodes & advisories
│
├── knowledge/
│   ├── decision_tree_nodes.json     # 39 decision tree nodes in 7 languages
│   ├── knowledge_base.json          # Core crop/disease/irrigation/fertilizer/weather data
│   ├── advisory_translations.json   # 7-language localized advisory content
│   └── translations.json            # Multilingual prompts & options
│
├── static/
│   ├── index.html                   # Single-page frontend
│   ├── script.js                    # UI logic, per-option TTS, STT, 3-layer voice matching
│   └── style.css                    # Responsive green-themed UI
│
└── tests/
    ├── test_rule_engine.js          # Rule engine + 7-language advisory tests (6 test blocks)
    └── test_voice_matcher.js        # Voice NLP matcher tests (8 tests)
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** v18+
- **MongoDB** running locally on `mongodb://127.0.0.1:27017`
- **Python 3.8+** with `SpeechRecognition` and `deep-translator` (optional, for server-side STT)

### Installation

```bash
# 1. Clone the repo
git clone https://github.com/akanksha312kumari/KrishiMitra.git
cd KrishiMitra

# 2. Install Node dependencies
npm install

# 3. Set up environment (optional — defaults work out of the box)
cp .env.example .env

# 4. (Optional) Install Python dependencies for STT fallback
pip install SpeechRecognition deep-translator

# 5. Start the server (auto-seeds MongoDB on first run)
npm start
```

Open **http://127.0.0.1:5000** in your browser.

---

## 🌐 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/languages` | List supported languages and locales |
| `POST` | `/api/location/language` | Suggest regional language from GPS coordinates or state |
| `POST` | `/api/decision/start` | Start a new decision tree session |
| `POST` | `/api/decision/next` | Process selected option and return next node or advisory |
| `GET` | `/api/advisory` | Fetch localized advisory by category, key, soil, season, and `lang` |
| `GET` | `/api/crops` | List supported crops |
| `GET` | `/api/tts?text=...&lang=bn` | Text-to-speech audio stream (cached MP3) |
| `POST` | `/api/voice/transcribe` | Server-side speech-to-text fallback (Python) |
| `POST` | `/api/voice/process` | NLP match transcript to current options |
| `POST` | `/api/reset` | Reset decision session state |
| `POST` | `/api/chat` | Legacy chat compatibility endpoint |

---

## 🗣️ Supported Languages

| Language | Code | UI & Tree | Advisories | TTS | STT |
|---|---|---|---|---|---|
| বাংলা (Bengali) | `bn` | ✅ | ✅ | ✅ | ✅ |
| हिंदी (Hindi) | `hi` | ✅ | ✅ | ✅ | ✅ |
| English | `en` | ✅ | ✅ | ✅ | ✅ |
| मराठी (Marathi) | `mr` | ✅ | ✅ | ✅ | ✅ |
| ਪੰਜਾਬੀ (Punjabi) | `pa` | ✅ | ✅ | ✅ | ✅ |
| தமிழ் (Tamil) | `ta` | ✅ | ✅ | ✅ | ✅ |
| తెలుగు (Telugu) | `te` | ✅ | ✅ | ✅ | ✅ |

---

## 🧪 Running Tests

```bash
# Rule engine + multilingual advisory flow (6 test blocks)
npm test

# Voice NLP matcher (8 tests)
node tests/test_voice_matcher.js
```

---

## 🔊 How Voice Matching Works

When a farmer speaks, the transcript goes through 3 layers:

1. **Direct & Keyword Map** — instant offline match against option labels and multilingual keyword arrays (priority-scored)
2. **Fuzzy Similarity** — edit-distance similarity against displayed option text (threshold: 0.55)
3. **Server NLP** — `POST /api/voice/process` for server-side semantic matching

The first layer that returns a confident match wins. Each question and option card also provides a `🔊` speaker button for one-tap regional audio playback.

---

## ⚙️ Environment Variables

| Variable | Default | Description |
|---|---|---|
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/krishimitra` | MongoDB connection string |
| `PORT` | `5000` | Server port |

Copy `.env.example` to `.env` to customize.
