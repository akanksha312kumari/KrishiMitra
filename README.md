# 🌱 KrishiMitra (কৃষি মিত্র)

> **Rule-Based Q&A Decision Tree Advisory System for Indian Farmers**  
> Multilingual voice-enabled agricultural chatbot — Bengali · Hindi · English

---

## ✨ Features

| Feature | Details |
|---|---|
| 🌳 **Decision Tree** | 4-step guided advisory: Category → Crop/Soil → Symptom/Season → Verified Advisory |
| 🗣️ **Voice Input (STT)** | Browser `SpeechRecognition` + Python server-side fallback (`stt_transcribe.py`) |
| 🔊 **Voice Output (TTS)** | High-quality regional TTS via `/api/tts` (Google Translate audio proxy) |
| 🌐 **Multilingual** | Bengali (বাংলা), Hindi (हिंदी), English — UI, questions, advisories all localized |
| 🧠 **3-Layer NLP Matching** | Keyword map → Fuzzy similarity → Server-side NLP for voice option matching |
| 🌾 **Crop Recommendations** | Soil × Season matrix (Alluvial, Loam, Clay × Kharif, Rabi, Zaid) |
| 🐛 **Disease & Pest Advisory** | Paddy blast, stem borer, wheat rust, maize blight + more |
| 💧 **Irrigation & Fertilizer** | Crop-specific guidance with agronomic details |
| 📍 **Auto Location** | Geolocation-based language suggestion |
| 🗄️ **MongoDB Backend** | 39 decision nodes + advisories seeded automatically on startup |

---

## 🏗️ Tech Stack

```
Frontend  : HTML5 · CSS3 · Vanilla JavaScript
Backend   : Node.js · Express.js
Database  : MongoDB (Mongoose ODM)
Python    : SpeechRecognition (server-side STT fallback)
TTS       : Google Translate TTS (proxied via /api/tts)
NLP       : Custom keyword map + Levenshtein fuzzy match
```

---

## 📁 Project Structure

```
KrishiMitra/
├── server.js                  # Express entry point
├── package.json
├── .env.example               # Environment variable template
│
├── config/
│   └── db.js                  # MongoDB connection
│
├── engine/
│   ├── ruleEngine.js          # Decision tree logic + multilingual labels
│   ├── nlpMatcher.js          # Server-side NLP keyword matcher
│   └── stt_transcribe.py      # Python STT fallback (SpeechRecognition)
│
├── models/
│   ├── DecisionNode.js        # Mongoose schema: decision tree nodes
│   └── Knowledge.js           # Mongoose schema: advisory knowledge base
│
├── routes/
│   └── api.js                 # REST API routes (/api/session, /api/tts, etc.)
│
├── seed/
│   └── seedDatabase.js        # Auto-seeds MongoDB with nodes + advisories
│
├── knowledge/
│   ├── decision_tree_nodes.json
│   ├── knowledge_base.json
│   └── translations.json
│
├── static/
│   ├── index.html             # Single-page frontend
│   ├── script.js              # UI logic, voice, TTS, NLP matching
│   └── style.css              # Responsive green-themed UI
│
└── tests/
    ├── test_rule_engine.js    # Rule engine + advisory flow tests (5 tests)
    └── test_voice_matcher.js  # Voice NLP matcher tests (8 tests)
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
| `POST` | `/api/session/start` | Start a new advisory session |
| `POST` | `/api/session/select` | Select a decision tree option |
| `GET` | `/api/tts?text=...&lang=bn` | Text-to-speech audio stream |
| `POST` | `/api/voice/transcribe` | Server-side speech-to-text (Python) |
| `POST` | `/api/voice/process` | NLP match transcript to options |
| `GET` | `/api/health` | Health check |

---

## 🗣️ Supported Languages

| Language | Code | UI | TTS | STT |
|---|---|---|---|---|
| বাংলা (Bengali) | `bn` | ✅ | ✅ | ✅ |
| हिंदी (Hindi) | `hi` | ✅ | ✅ | ✅ |
| English | `en` | ✅ | ✅ | ✅ |
| मराठी (Marathi) | `mr` | Partial | ✅ | ✅ |
| ਪੰਜਾਬੀ (Punjabi) | `pa` | Partial | ✅ | ✅ |

---

## 🧪 Running Tests

```bash
# Rule engine + advisory flow (5 tests)
npm test

# Voice NLP matcher (8 tests)
node tests/test_voice_matcher.js
```

---

## 🔊 How Voice Matching Works

When a farmer speaks, the transcript goes through 3 layers:

1. **Keyword Map** — instant offline match against multilingual keyword arrays (priority-scored)
2. **Fuzzy Similarity** — Levenshtein edit-distance against displayed option text (threshold: 0.55)
3. **Server NLP** — `POST /api/voice/process` for server-side semantic matching

The first layer that returns a confident match wins.

---

## ⚙️ Environment Variables

| Variable | Default | Description |
|---|---|---|
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/krishimitra` | MongoDB connection string |
| `PORT` | `5000` | Server port |

Copy `.env.example` to `.env` to customize.

---

## 📸 Screenshots

> _Coming soon_

---

## 📄 License

ISC © KrishiMitra Team
