let sessionState = {};
let currentLang = "bn"; // Default regional language (Bengali)
let currentOptions = [];
let currentQuestionText = "";
let currentAdvisoryText = "";

let recognition = null;
let isListening = false;
let currentAudioPlayer = null;
let ttsLock = false; // Global guard: prevents simultaneous TTS calls

// Media recording & timer variables
let mediaStream = null;
let mediaRecorder = null;
let audioChunks = [];
let recordingTimerInterval = null;
let recordingSeconds = 0;
let accumulatedTranscript = "";
let speechDebounceTimer = null;

const LOCALE_MAP = {
  en: "en-US",
  bn: "bn-IN",
  hi: "hi-IN",
  mr: "mr-IN",
  pa: "pa-IN",
  ta: "ta-IN",
  te: "te-IN"
};

const UI_TEXT = {
  en: {
    placeholder: "Speak or type an option...",
    selectBtn: "Select",
    micListening: "🎙️ Listening... Speak the option text",
    micError: "⚠️ Voice recognition error or mic permission denied.",
    micUnsupported: "⚠️ Web Speech not supported. Please click an option or type.",
    speakQuestion: "🔊 Listen Question",
    startOver: "🔄 Start Over",
    steps: ["1. Category", "2. Crop / Soil", "3. Symptom / Season", "4. Verified Advisory"],
    advisoryBadge: "✅ Verified Agricultural Advisory (MongoDB)",
    ttsListenBtn: "🔊 Listen Advisory (TTS)",
    startNewAdvisory: "🌱 Start New Advisory Query"
  },
  bn: {
    placeholder: "বিকল্পটি বলুন বা লিখুন...",
    selectBtn: "নির্বাচন",
    micListening: "🎙️ শুনছি... বিকল্পের নাম বা আপনার সমস্যাটি বলুন",
    micError: "⚠️ ভয়েস শনাক্তকরণ ত্রুটি বা মাইক্রোফোন অনুমতি প্রয়োজন।",
    micUnsupported: "⚠️ এই ব্রাউজারে অফলাইন ভয়েস সমর্থন নেই। অনুগ্রহ করে অপশন চাপুন বা লিখুন।",
    speakQuestion: "🔊 প্রশ্ন শুনুন",
    startOver: "🔄 নতুন শুরু",
    steps: ["১. বিষয়", "২. ফসল / মাটি", "৩. লক্ষণ / মরশুম", "৪. যাচাইকৃত পরামর্শ"],
    advisoryBadge: "✅ যাচাইকৃত কৃষি পরামর্শ (MongoDB)",
    ttsListenBtn: "🔊 পরামর্শ শুনুন (TTS)",
    startNewAdvisory: "🌱 নতুন পরামর্শ অনুসন্ধান শুরু করুন"
  },
  hi: {
    placeholder: "विकल्प बोलें या लिखें...",
    selectBtn: "चुनें",
    micListening: "🎙️ सुन रहा हूँ... विकल्प या समस्या का नाम बोलें",
    micError: "⚠️ वॉइस पहचान त्रुटि या माइक अनुमति की आवश्यकता है।",
    micUnsupported: "⚠️ वॉइस पहचान समर्थित नहीं है। कृपया विकल्प चुनें या लिखें।",
    speakQuestion: "🔊 प्रश्न सुनें",
    startOver: "🔄 पुनः आरंभ",
    steps: ["१. श्रेणी", "२. फसल / मिट्टी", "३. लक्षण / मौसम", "४. प्रमाणित सलाह"],
    advisoryBadge: "✅ प्रमाणित कृषि सलाह (MongoDB)",
    ttsListenBtn: "🔊 सलाह सुनें (TTS)",
    startNewAdvisory: "🌱 नई सलाह खोज शुरू करें"
  },
  mr: {
    placeholder: "पर्याय बोला किंवा टाइप करा...",
    selectBtn: "निवडा",
    micListening: "🎙️ ऐकत आहे... पर्यायाचे नाव बोला",
    micError: "⚠️ आवाज ओळख त्रुटी किंवा माइक परवानगी आवश्यक आहे.",
    micUnsupported: "⚠️ या ब्राउझरमध्ये आवाज ओळख उपलब्ध नाही. पर्याय निवडा किंवा टाइप करा.",
    speakQuestion: "🔊 प्रश्न ऐका",
    startOver: "🔄 पुन्हा सुरू करा",
    steps: ["१. विषय", "२. पीक / माती", "३. लक्षणे / हंगाम", "४. प्रमाणित सल्ला"],
    advisoryBadge: "✅ प्रमाणित कृषी सल्ला (MongoDB)",
    ttsListenBtn: "🔊 सल्ला ऐका (TTS)",
    startNewAdvisory: "🌱 नवीन सल्ला शोध सुरू करा"
  },
  pa: {
    placeholder: "ਵਿਕਲਪ ਬੋਲੋ ਜਾਂ ਲਿਖੋ...",
    selectBtn: "ਚੁਣੋ",
    micListening: "🎙️ ਸੁਣ ਰਿਹਾ ਹਾਂ... ਵਿਕਲਪ ਦਾ ਨਾਮ ਬੋਲੋ",
    micError: "⚠️ ਆਵਾਜ਼ ਪਛਾਣ ਗਲਤੀ ਜਾਂ ਮਾਈਕ ਦੀ ਇਜਾਜ਼ਤ ਲੋੜੀਂਦੀ ਹੈ।",
    micUnsupported: "⚠️ ਆਵਾਜ਼ ਪਛਾਣ ਸਮਰਥਿਤ ਨਹੀਂ ਹੈ। ਵਿਕਲਪ ਚੁਣੋ ਜਾਂ ਲਿਖੋ।",
    speakQuestion: "🔊 ਸਵਾਲ ਸੁਣੋ",
    startOver: "🔄 ਦੁਬਾਰਾ ਸ਼ੁਰੂ ਕਰੋ",
    steps: ["੧. ਸ਼੍ਰੇਣੀ", "੨. ਫਸਲ / ਮਿੱਟੀ", "੩. ਲੱਛਣ / ਸੀਜ਼ਨ", "੪. ਪ੍ਰਮਾਣਿਤ ਸਲਾਹ"],
    advisoryBadge: "✅ ਪ੍ਰਮਾਣਿਤ ਖੇਤੀਬਾੜੀ ਸਲਾਹ (MongoDB)",
    ttsListenBtn: "🔊 ਸਲਾਹ ਸੁਣੋ (TTS)",
    startNewAdvisory: "🌱 ਨਵੀਂ ਸਲਾਹ ਖੋਜ ਸ਼ੁਰੂ ਕਰੋ"
  },
  ta: {
    placeholder: "விருப்பத்தை பேசவும் அல்லது தட்டச்சு செய்யவும்...",
    selectBtn: "தேர்ந்தெடு",
    micListening: "🎙️ கேட்கிறது... விருப்பத்தைக் கூறவும்",
    micError: "⚠️ குரல் அடையாளப் பிழை அல்லது மைக் அனுமதி தேவை.",
    micUnsupported: "⚠️ குரல் அடையாளம் ஆதரிக்கப்படவில்லை. விருப்பத்தைத் தட்டவும் அல்லது தட்டச்சு செய்யவும்.",
    speakQuestion: "🔊 கேள்வியைக் கேள்",
    startOver: "🔄 மீண்டும் தொடங்கு",
    steps: ["1. வகை", "2. பயிர் / மண்", "3. அறிகுறி / பருவம்", "4. சரிபார்க்கப்பட்ட ஆலோசனை"],
    advisoryBadge: "✅ சரிபார்க்கப்பட்ட வேளாண் ஆலோசனை (MongoDB)",
    ttsListenBtn: "🔊 ஆலோசனையைக் கேள் (TTS)",
    startNewAdvisory: "🌱 புதிய ஆலோசனையைத் தொடங்கு"
  },
  te: {
    placeholder: "ఎంపికను మాట్లాడండి లేదా టైప్ చేయండి...",
    selectBtn: "ఎంచుకోండి",
    micListening: "🎙️ వింటోంది... ఎంపిక పేరు చెప్పండి",
    micError: "⚠️ వాయిస్ గుర్తింపు లోపం లేదా మైక్ అనుమతి అవసరం.",
    micUnsupported: "⚠️ వాయిస్ గుర్తింపుకు మద్దతు లేదు. ఎంపికను నొక్కండి లేదా టైప్ చేయండి.",
    speakQuestion: "🔊 ప్రశ్న వినండి",
    startOver: "🔄 మళ్ళీ ప్రారంభించండి",
    steps: ["1. వర్గం", "2. పంట / నేల", "3. లక్షణం / కాలం", "4. ధృవీకరించబడిన సలహా"],
    advisoryBadge: "✅ ధృవీకరించబడిన వ్యవసాయ సలహా (MongoDB)",
    ttsListenBtn: "🔊 సలహా వినండి (TTS)",
    startNewAdvisory: "🌱 కొత్త సలహా శోధన ప్రారంభించండి"
  }
};

// Client-side Multilingual Keyword Map for Instant Cross-Lingual Translation & Matching
const KEYWORD_MAP = {
  opt_disease: {
    category: 'disease_pest',
    priority: 10,
    en: ['disease', 'diseases', 'pest', 'pests', 'insect', 'insects', 'bug', 'bugs', 'borer', 'blast', 'blight', 'aphid', 'aphids', 'rot', 'yellow', 'yellowing', 'fungal', 'fungus', 'infection', 'sick', 'cure', 'remedy', 'remedies', 'pesticide', 'damage', 'poka', 'rog', 'pokamakor', 'majra', 'dhowsa', 'holud', 'kitpotongo'],
    bn: ['রোগ', 'বালাই', 'পোকা', 'কীট', 'মাজরা', 'ব্লাস্ট', 'ধ্বসা', 'জাব', 'পচা', 'হলুদ', 'কীটপতঙ্গ', 'ক্ষতি', 'রোগবালাই', 'প্রতিকার', 'দমন', 'পোকামাকড়', 'কীটনাশক', 'জীবাণু', 'ছত্রাক', 'পোকা দমন'],
    hi: ['रोग', 'कीट', 'बीमारी', 'कीड़ा', 'कीड़े', 'ब्लास्ट', 'झुलसा', 'माहू', 'छेदक', 'सड़न', 'पीलापन', 'उपचार', 'कीटनाशक', 'प्रबंधन']
  },
  opt_crop_rec: {
    category: 'crop_recommendation',
    priority: 5,
    en: ['recommendation', 'recommend', 'suggestion', 'suggest', 'which crop', 'what crop', 'crop selection', 'soil recommendation', 'select crop', 'what to grow', 'plant suggestion', 'sowing advice', 'suitable crop', 'fosol', 'foshol', 'chash', 'mati'],
    bn: ['ফসল নির্বাচন', 'ফসল পরামর্শ', 'কোন ফসল', 'কি ফসল', 'উপযুক্ত ফসল', 'চাষ পরামর্শ', 'মাটি অনুযায়ী ফসল', 'ফসল', 'চাষাবাদ', 'চাষ', 'জমি', 'মাটি'],
    hi: ['फसल चयन', 'फसल सुझाव', 'कौन सी फसल', 'क्या बोएं', 'सिफारिश', 'उपयुक्त फसल', 'मिट्टी अनुसार फसल']
  },
  opt_fertilizer: {
    category: 'fertilizer',
    priority: 9,
    en: ['fertilizer', 'fertilizers', 'fertiliser', 'guidance', 'urea', 'dap', 'npk', 'potash', 'manure', 'compost', 'nutrition', 'nutrients', 'soil nutrition', 'bio-fertilizer', 'dosage', 'feed plant', 'sar', 'shash', 'proyog', 'gobar'],
    bn: ['সার', 'সার প্রয়োগ', 'ইউরিয়া', 'ডিএপি', 'পটাশ', 'জৈব সার', 'গোবর', 'খত', 'পুষ্টি', 'রাসায়নিক সার', 'সারের মাত্রা', 'নির্দেশিকা', 'খাদ'],
    hi: ['उर्वरक', 'खाद', 'यूरिया', 'डीएपी', 'पोटाश', 'जैविक खाद', 'पोषण', 'पोषक तत्व', 'मात्रा', 'सलाह']
  },
  opt_irrigation: {
    category: 'irrigation',
    priority: 9,
    en: ['irrigation', 'water', 'watering', 'schedule', 'moisture', 'dry', 'drought', 'pump', 'water supply', 'canal', 'drip', 'sprinkler', 'flood', 'sech', 'jol', 'pani', 'jolsech'],
    bn: ['সেচ', 'জল', 'পানি', 'সেচ সূচী', 'জলসেচ', 'কত জল', 'কত পানি', 'খরা', 'নলকূপ', 'ড্রিপ', 'পাম্প', 'সেচ ব্যবস্থা'],
    hi: ['सिंचाई', 'पानी', 'जल', 'सिंचाई अनुसूची', 'पानी देना', 'नमी', 'सूखा', 'पंप', 'ड्रिप']
  },
  opt_weather: {
    category: 'weather',
    priority: 9,
    en: ['weather', 'forecast', 'rain', 'rainfall', 'storm', 'cyclone', 'fog', 'heat', 'heatwave', 'temperature', 'wind', 'frost', 'clouds', 'climate', 'monsoon', 'abohawa', 'bristi', 'jhor', 'kuasha', 'gorom'],
    bn: ['আবহাওয়া', 'সতর্কবার্তা', 'বৃষ্টি', 'বৃষ্টিপাত', 'ভারী বৃষ্টি', 'ঝড়', 'ঘূর্ণিঝড়', 'কুয়াশা', 'গরম', 'দাবদাহ', 'তাপপ্রবাহ', 'বাতাস', 'পূর্বাভাস', 'আবহাওয়ার খবর'],
    hi: ['मौसम', 'सलाह', 'बारिश', 'वर्षा', 'तूफान', 'आंधी', 'कोहरा', 'गर्मी', 'लू', 'तापमान', 'हवा', 'पूर्वानुमान']
  },

  // Crops
  crop_paddy: {
    en: ['paddy', 'rice', 'dhan', 'chawal', 'dhaner', 'dhane', 'amon', 'boro', 'aush'],
    bn: ['ধান', 'চাল', 'প্যাডি', 'আমন', 'আউশ', 'বোরো', 'ধানের'],
    hi: ['धान', 'चावल']
  },
  crop_wheat: {
    en: ['wheat', 'gehu', 'gehun', 'gom', 'gomer'],
    bn: ['গম', 'গমের'],
    hi: ['गेहूं', 'गेहूँ', 'कनक']
  },
  crop_potato: {
    en: ['potato', 'potatoes', 'aloo', 'alu', 'alor', 'alute'],
    bn: ['আলু', 'আলুর'],
    hi: ['आलू']
  },
  crop_mustard: {
    en: ['mustard', 'sarson', 'rai', 'sorisha', 'shorshe'],
    bn: ['সরিষা', 'সরষে', 'সরিষার'],
    hi: ['सरसों', 'राई']
  },
  crop_vegetables: {
    en: ['vegetable', 'vegetables', 'tomato', 'brinjal', 'chilli', 'eggplant', 'sabzi', 'sobji', 'begun'],
    bn: ['শাকসবজি', 'সবজি', 'টমেটো', 'বেগুন', 'মরিচ'],
    hi: ['सब्जी', 'सब्जियां', 'टमाटर', 'बैंगन', 'मिर्च']
  },

  // Soil Types
  soil_clay: {
    en: ['clay', 'clayey', 'heavy soil', 'kada', 'etel'],
    bn: ['কাদা মাটি', 'এঁটেল মাটি', 'কাদা'],
    hi: ['चिकनी मिट्टी', 'मटियार']
  },
  soil_sandy: {
    en: ['sandy', 'sand', 'light soil', 'bele', 'balu'],
    bn: ['বেলে মাটি', 'বেলে'],
    hi: ['बलुई मिट्टी', 'रेतीली मिट्टी']
  },
  soil_loamy: {
    en: ['loamy', 'loam', 'loam soil', 'doash'],
    bn: ['দোআঁশ মাটি', 'দোআঁশ'],
    hi: ['दोमट मिट्टी', 'दोमट']
  },
  soil_alluvial: {
    en: ['alluvial', 'alluvium', 'silt', 'river soil', 'poli'],
    bn: ['পলি মাটি', 'পলি'],
    hi: ['जलोढ़ मिट्टी', 'कछार']
  },

  // Seasons
  kharif: {
    en: ['kharif', 'monsoon', 'rainy', 'autumn', 'khorif', 'borsha'],
    bn: ['খরিফ', 'বর্ষাকাল', 'বর্ষা'],
    hi: ['खरीफ', 'मानसून', 'बरसात']
  },
  rabi: {
    en: ['rabi', 'winter', 'cold', 'robi', 'shit'],
    bn: ['রবি', 'শীতকাল', 'শীত'],
    hi: ['रबी', 'सर्दी', 'जाड़ा']
  },
  zaid: {
    en: ['zaid', 'summer', 'hot', 'jayed', 'grissho'],
    bn: ['জায়েদ', 'গ্রীষ্মকাল', 'গরম'],
    hi: ['जायद', 'गर्मी']
  },

  // Symptoms
  sym_paddy_yellowing: {
    en: ['paddy yellow', 'paddy yellowing', 'yellowing leaves', 'yellow leaves', 'chlorosis', 'halud', 'holud'],
    bn: ['ধানের পাতা হলুদ', 'পাতা হলুদ', 'হলুদ হওয়া', 'হলুদ পাতা'],
    hi: ['धान में पीलापन', 'पीली पत्तियां', 'पत्तियों का पीलापन']
  },
  sym_paddy_blast: {
    en: ['blast', 'paddy blast', 'leaf blast', 'neck blast', 'spindle spots', 'blast rog'],
    bn: ['ব্লাস্ট', 'ধানের ব্লাস্ট', 'ব্লাস্ট রোগ'],
    hi: ['ब्लास्ट', 'धान का ब्लास्ट', 'झोंका रोग']
  },
  sym_stem_borer: {
    en: ['stem borer', 'borer', 'dead heart', 'whitehead', 'majra poka', 'majra'],
    bn: ['মাজরা', 'মাজরা পোকা', 'কাণ্ড ছিদ্রকারী'],
    hi: ['तना छेदक', 'तना बेधक']
  },
  sym_aphids: {
    en: ['aphid', 'aphids', 'greenfly', 'blackfly', 'sap sucking', 'jab poka', 'jaab'],
    bn: ['জাব', 'জাব পোকা'],
    hi: ['माहू', 'चेपा']
  },
  sym_root_rot: {
    en: ['root rot', 'collar rot', 'damping off', 'pocha', 'shikhor pocha'],
    bn: ['শিকড় পচা', 'গোড়া পচা', 'শিকড় পচা', 'পচা রোগ'],
    hi: ['जड़ सड़न', 'कॉलर रॉट']
  },
  sym_potato_blight: {
    en: ['blight', 'late blight', 'early blight', 'potato blight', 'dhowsa', 'alor dhowsa'],
    bn: ['ধ্বসা', 'আলুর ধ্বসা', 'ব্লাইট', 'নাবি ধ্বসা', 'ধ্বসা রোগ'],
    hi: ['झुलसा', 'आलू का झुलसा']
  },
  sym_fruit_borer: {
    en: ['fruit borer', 'fruit worm', 'pod borer', 'fol poka'],
    bn: ['ফল ছিদ্রকারী পোকা', 'ফল পোকা'],
    hi: ['फल छेदक']
  },
  sym_whitefly: {
    en: ['whitefly', 'white fly', 'leaf curl', 'shada machi'],
    bn: ['সাদা মাছি', 'পাতা কোঁকড়ানো'],
    hi: ['सफेद मक्खी']
  },

  // Weather
  w_rain: {
    en: ['rain', 'heavy rain', 'downpour', 'flood', 'bristi'],
    bn: ['বৃষ্টি', 'ভারী বৃষ্টি', 'অতিবৃষ্টি', 'বৃষ্টিপাত'],
    hi: ['बारिश', 'वर्षा', 'भारी वर्षा']
  },
  w_fog: {
    en: ['fog', 'dense fog', 'mist', 'kuasha'],
    bn: ['কুয়াশা', 'ঘন কুয়াশা'],
    hi: ['कोहरा', 'घना कोहरा']
  },
  w_heat: {
    en: ['heat', 'heatwave', 'hot', 'sunstroke', 'gorom', 'tap'],
    bn: ['গরম', 'দাবদাহ', 'তাপপ্রবাহ', 'তীব্র গরম'],
    hi: ['गर्मी', 'लू', 'तेज धूप']
  },
  w_storm: {
    en: ['storm', 'cyclone', 'thunderstorm', 'gale', 'jhor', 'tofan', 'tufan'],
    bn: ['ঝড়', 'ঘূর্ণিঝড়', 'কালবৈশাখী', 'তুফান'],
    hi: ['तूफान', 'आंधी', 'चक्रवात']
  }
};

document.addEventListener("DOMContentLoaded", () => {
  initSpeechRecognition();
  detectUserLocation();
  startDecisionTree();
});

// Location Detection API
function detectUserLocation() {
  const locText = document.getElementById("locationText");
  const suggestedBadge = document.getElementById("suggestedLangBadge");

  if (!navigator.geolocation) {
    locText.innerText = "Location: Regional Default (West Bengal)";
    suggestedBadge.innerText = "বাংলা (Bengali)";
    fetchLocationLanguage(null, null);
    return;
  }

  locText.innerText = "Detecting GPS Location...";

  navigator.geolocation.getCurrentPosition(
    (position) => {
      const lat = position.coords.latitude;
      const lon = position.coords.longitude;
      locText.innerText = `📍 Location: Lat ${lat.toFixed(2)}, Lon ${lon.toFixed(2)}`;
      fetchLocationLanguage(lat, lon);
    },
    (err) => {
      console.warn("Geolocation fallback:", err.message);
      locText.innerText = "📍 Location: Regional India";
      fetchLocationLanguage(null, null);
    }
  );
}

async function fetchLocationLanguage(latitude, longitude) {
  try {
    const res = await fetch("/api/location/language", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ latitude, longitude })
    });
    const data = await res.json();
    if (data.suggestedLanguage) {
      currentLang = data.suggestedLanguage;
      document.getElementById("langSelect").value = currentLang;
      document.getElementById("suggestedLangBadge").innerText = `${data.languageDetails.nativeName} (${data.languageDetails.name})`;
      updateUITexts();
      startDecisionTree();
    }
  } catch (err) {
    console.error("Error detecting language:", err);
  }
}

// Start / Reset Decision Tree
async function startDecisionTree() {
  stopSpeech();
  document.getElementById("pathHistory").innerHTML = "";
  document.getElementById("advisoryCard").style.display = "none";
  document.getElementById("activeQuestionCard").style.display = "flex";
  hideTranslationTag();

  try {
    const res = await fetch("/api/decision/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lang: currentLang })
    });
    const data = await res.json();
    sessionState = data.sessionState || {};
    renderQuestionNode(data);
  } catch (err) {
    console.error("Error starting decision tree:", err);
  }
}

function resetDecisionTree() {
  startDecisionTree();
}

function changeLanguage() {
  currentLang = document.getElementById("langSelect").value;
  updateUITexts();
  startDecisionTree();
}

function updateUITexts() {
  const texts = UI_TEXT[currentLang] || UI_TEXT["en"];
  document.getElementById("userInput").placeholder = texts.placeholder;
  document.getElementById("sendBtnText").innerText = texts.selectBtn;

  const btnStartOver = document.getElementById("btnStartOver");
  if (btnStartOver && texts.startOver) btnStartOver.innerText = texts.startOver;

  const advisoryBadge = document.getElementById("advisoryBadge");
  if (advisoryBadge && texts.advisoryBadge) advisoryBadge.innerText = texts.advisoryBadge;

  const ttsListenBtn = document.getElementById("ttsListenBtn");
  if (ttsListenBtn && texts.ttsListenBtn) ttsListenBtn.innerText = texts.ttsListenBtn;

  const btnStartNew = document.getElementById("btnStartNewAdvisory");
  if (btnStartNew && texts.startNewAdvisory) btnStartNew.innerText = texts.startNewAdvisory;

  for (let i = 1; i <= 4; i++) {
    const sElem = document.getElementById(`step${i}`);
    if (sElem && texts.steps && texts.steps[i - 1]) {
      sElem.innerText = texts.steps[i - 1];
    }
  }
}

function formatAdvisoryHtml(text) {
  const escaped = (text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  return escaped
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\n/g, "<br>");
}

// Render Decision Tree Question & Option Cards
function renderQuestionNode(data) {
  currentQuestionText = data.question || "";
  currentOptions = data.options || [];

  updateStepTracker(data.stepNumber || 1, data.isAdvisoryNode);

  if (data.isAdvisoryNode) {
    // Show Final Advisory Card
    document.getElementById("activeQuestionCard").style.display = "none";
    document.getElementById("advisoryCard").style.display = "flex";

    const adv = data.advisoryData || {};
    document.getElementById("advisoryTitle").innerText = adv.title || "Agricultural Advisory";
    currentAdvisoryText = `${adv.title}\n\n${adv.content}`;
    document.getElementById("advisoryBody").innerHTML = formatAdvisoryHtml(adv.content || "Advisory information retrieved successfully.");

    speakText(currentAdvisoryText, currentLang);
    return;
  }

  // Show Q&A Question Card
  document.getElementById("advisoryCard").style.display = "none";
  document.getElementById("activeQuestionCard").style.display = "flex";

  document.getElementById("questionText").innerText = currentQuestionText;

  // Render Options Grid Cards
  const grid = document.getElementById("optionsGrid");
  grid.innerHTML = "";

  currentOptions.forEach(opt => {
    const item = document.createElement("div");
    item.className = "option-item";

    const btn = document.createElement("button");
    btn.className = "option-btn";
    btn.id = `optBtn_${opt.optionId}`;
    btn.innerHTML = `<span class="opt-bullet">🌱</span> <span>${opt.text}</span>`;
    btn.onclick = () => selectOption(opt.optionId, opt.text);

    const speakOptBtn = document.createElement("button");
    speakOptBtn.type = "button";
    speakOptBtn.className = "option-speak-btn";
    speakOptBtn.innerText = "🔊";
    speakOptBtn.title = UI_TEXT[currentLang]?.speakQuestion || "Listen";
    speakOptBtn.setAttribute("aria-label", `Listen option: ${opt.text}`);
    speakOptBtn.onclick = (e) => {
      e.stopPropagation();
      speakOption(opt.text, speakOptBtn);
    };

    item.appendChild(btn);
    item.appendChild(speakOptBtn);
    grid.appendChild(item);
  });

  // Automatically read question aloud
  speakText(currentQuestionText, currentLang);
}

// Select an option from decision tree
async function selectOption(optionId, optionText) {
  stopSpeech();
  appendPathHistory(currentQuestionText, optionText);

  try {
    const res = await fetch("/api/decision/next", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        selectedOptionId: optionId,
        sessionState: sessionState,
        lang: currentLang
      })
    });

    const data = await res.json();
    sessionState = data.sessionState || {};
    renderQuestionNode(data);
  } catch (err) {
    console.error("Error processing option selection:", err);
  }
}

// Process Input (Typed or Spoken)
function submitTextOption() {
  const text = (document.getElementById("userInput").value || "").trim();
  if (!text) return;
  document.getElementById("userInput").value = "";
  processSpokenTranscript(text);
}

function handleKeyPress(e) {
  if (e.key === "Enter") {
    submitTextOption();
  }
}

function appendPathHistory(qText, aText) {
  const history = document.getElementById("pathHistory");
  const chip = document.createElement("div");
  chip.className = "history-chip";
  chip.innerHTML = `<strong>Selected:</strong> ${aText}`;
  history.appendChild(chip);
}

function updateStepTracker(stepNumber, isAdvisory) {
  for (let i = 1; i <= 4; i++) {
    const elem = document.getElementById(`step${i}`);
    if (elem) {
      if (i <= stepNumber || (isAdvisory && i === 4)) {
        elem.classList.add("active");
      } else {
        elem.classList.remove("active");
      }
    }
  }
}

// ==========================================
// Voice & Multilingual Translation Engine
// ==========================================

function matchClientSpeechIntent(text) {
  if (!text || typeof text !== 'string') return null;
  const clean = text.trim().toLowerCase();
  if (!clean) return null;

  // 1. Direct label match
  for (const opt of currentOptions) {
    const optLabel = (opt.text || '').toLowerCase().replace(/^[^\w\u0900-\u09FF\u0A00-\u0A7F\u0B80-\u0BFF\u0C00-\u0C7F]+/, '').trim();
    if (optLabel.length > 2 && (clean === optLabel || clean.includes(optLabel) || optLabel.includes(clean))) {
      return { optionId: opt.optionId, text: opt.text, confidence: 0.98, type: 'direct' };
    }
  }

  // 2. Keyword & Semantic Matching across languages
  let best = null;
  let maxScore = 0;

  for (const opt of currentOptions) {
    const optId = opt.optionId;
    let score = 0;

    const map = KEYWORD_MAP[optId];
    if (map) {
      const priority = map.priority || 5;
      const allWords = [...(map.en || []), ...(map.bn || []), ...(map.hi || [])];
      for (const w of allWords) {
        const lw = w.toLowerCase();
        if (clean === lw) {
          score += (20 * priority);
        } else if (clean.includes(lw)) {
          score += (10 * priority) + lw.length;
        } else if (lw.includes(clean) && clean.length > 3) {
          score += (5 * priority);
        }
      }
    }

    // Seasonal soil alias checking (loamy_k, etc.)
    if (optId.includes('kharif') || optId.endsWith('_k')) {
      const kWords = [...(KEYWORD_MAP.kharif.en), ...(KEYWORD_MAP.kharif.bn), ...(KEYWORD_MAP.kharif.hi)];
      for (const w of kWords) if (clean.includes(w.toLowerCase())) score += 25;
    } else if (optId.includes('rabi') || optId.endsWith('_r')) {
      const rWords = [...(KEYWORD_MAP.rabi.en), ...(KEYWORD_MAP.rabi.bn), ...(KEYWORD_MAP.rabi.hi)];
      for (const w of rWords) if (clean.includes(w.toLowerCase())) score += 25;
    } else if (optId.includes('zaid') || optId.endsWith('_z')) {
      const zWords = [...(KEYWORD_MAP.zaid.en), ...(KEYWORD_MAP.zaid.bn), ...(KEYWORD_MAP.zaid.hi)];
      for (const w of zWords) if (clean.includes(w.toLowerCase())) score += 25;
    }

    // Fertilizer/Irrigation crop alias
    if (optId.startsWith('fert_') || optId.startsWith('irr_')) {
      const cropKey = optId.replace(/^(fert_|irr_)/, '');
      const cropLookup = `crop_${cropKey.toLowerCase()}`;
      if (KEYWORD_MAP[cropLookup]) {
        const cWords = [...(KEYWORD_MAP[cropLookup].en || []), ...(KEYWORD_MAP[cropLookup].bn || []), ...(KEYWORD_MAP[cropLookup].hi || [])];
        for (const w of cWords) if (clean.includes(w.toLowerCase())) score += 30;
      }
    }

    if (score > maxScore) {
      maxScore = score;
      best = { optionId: opt.optionId, text: opt.text, score };
    }
  }

  if (best && maxScore >= 10) {
    return best;
  }

  return null;
}

// Process Recognized Speech Transcript: Translate & Match
async function processSpokenTranscript(transcript) {
  const statusElem = document.getElementById("voiceStatus");
  statusElem.className = "voice-status";
  statusElem.innerText = `🗣️ Heard: "${transcript}"`;

  // 1. Try Client-side instant NLP translation match
  let matched = matchClientSpeechIntent(transcript);

  // 2. If not matched, query backend NLP translation endpoint
  if (!matched && currentOptions.length > 0) {
    try {
      const res = await fetch("/api/voice/process", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: transcript,
          currentOptions: currentOptions,
          lang: currentLang,
          sessionState: sessionState
        })
      });
      const data = await res.json();
      if (data.success && data.matchedOptionId) {
        matched = { optionId: data.matchedOptionId, text: data.matchedOptionText };
      }
    } catch (e) {
      console.warn("Server NLP match fallback error:", e);
    }
  }

  // 3. Handle Matched Option
  if (matched) {
    showTranslationTag(transcript, matched.text);

    // Highlight target button on screen
    const optBtn = document.getElementById(`optBtn_${matched.optionId}`);
    if (optBtn) {
      optBtn.classList.add("highlighted");
      optBtn.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    // Speak audio confirmation in the current regional language
    // NOTE: Do NOT speakText(matched.text) here — the next renderQuestionNode()
    // call (via selectOption) will speak the next question automatically.
    // Speaking here would cause two simultaneous voices.

    // Advance decision tree after brief 650ms confirmation
    setTimeout(() => {
      if (optBtn) optBtn.classList.remove("highlighted");
      selectOption(matched.optionId, matched.text);
    }, 650);
  } else {
    statusElem.className = "voice-status error";
    statusElem.innerText = `🗣️ Heard: "${transcript}" (No matching agricultural option found. Please speak or tap an option above.)`;
  }
}

function showTranslationTag(original, matchedText) {
  const tag = document.getElementById("translationTag");
  if (!tag) return;
  tag.style.display = "inline-block";
  tag.innerHTML = `🗣️ <em>"${original}"</em> ➔ 🌐 <strong>Translated & Matched:</strong> ${matchedText}`;
}

function hideTranslationTag() {
  const tag = document.getElementById("translationTag");
  if (tag) tag.style.display = "none";
}

// =======================================================
// Robust Regional Text-to-Speech Engine (Bengali, Hindi, English)
// =======================================================

function updateSpeakingUI(isSpeaking, activeOptionBtn = null) {
  const speakBtns = document.querySelectorAll(".speak-btn, .tts-listen-btn");
  speakBtns.forEach(btn => {
    if (isSpeaking && !activeOptionBtn) {
      btn.classList.add("playing");
      if (!btn.dataset.originalText) btn.dataset.originalText = btn.innerText;
      btn.innerText = "🔊 Speaking...";
    } else {
      btn.classList.remove("playing");
      if (btn.dataset.originalText) btn.innerText = btn.dataset.originalText;
    }
  });

  document.querySelectorAll(".option-speak-btn.playing").forEach(btn => {
    btn.classList.remove("playing");
  });
  if (isSpeaking && activeOptionBtn) {
    activeOptionBtn.classList.add("playing");
  }
}

function speakText(text, lang = null, { interrupt = false, optionBtn = null } = {}) {
  if (!text) return;
  if (!interrupt && ttsLock) {
    console.log("[TTS] Blocked: another TTS is already playing.");
    return;
  }
  const targetLang = (lang || currentLang || 'bn').toLowerCase();

  // Stop any active audio or speech
  stopSpeech();

  // Clean text: strip emojis, markdown symbols, extra whitespace
  const cleanText = text
    .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\uFE0F]/gu, '')
    .replace(/[*_#~`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleanText) return;

  ttsLock = true; // Acquire the lock
  updateSpeakingUI(true, optionBtn);

  // Strategy 1: High-Quality Online Regional TTS (/api/tts)
  // Provides fluent, human-sounding Bengali (and other Indian languages) on any browser/OS
  const ttsUrl = `/api/tts?text=${encodeURIComponent(cleanText)}&lang=${encodeURIComponent(targetLang)}`;
  const audio = new Audio(ttsUrl);
  currentAudioPlayer = audio;

  let didFallback = false; // Prevents double fallback calls

  audio.oncanplaythrough = () => {
    // Audio loaded successfully — no fallback needed
    didFallback = true; // mark: we're playing via HTML Audio, suppress any catch fallback
  };

  audio.onended = () => {
    ttsLock = false; // Release the lock
    updateSpeakingUI(false);
    currentAudioPlayer = null;
  };

  audio.onerror = (err) => {
    console.warn("Online regional TTS audio error, falling back to browser SpeechSynthesis:", err);
    currentAudioPlayer = null;
    if (!didFallback) {
      didFallback = true;
      speakWithBrowserSynthesis(cleanText, targetLang);
    } else {
      ttsLock = false; // Release if we had already flagged didFallback but audio errored
      updateSpeakingUI(false);
    }
  };

  const playPromise = audio.play();
  if (playPromise !== undefined) {
    playPromise.catch(err => {
      // NotAllowedError = browser autoplay policy — release lock so manual clicks work
      // Other errors = genuine failure → fallback to browser synthesis
      if (!didFallback && err.name !== 'NotAllowedError') {
        didFallback = true;
        console.warn("Audio play failed (not autoplay policy), using SpeechSynthesis fallback:", err.message);
        speakWithBrowserSynthesis(cleanText, targetLang);
      } else if (err.name === 'NotAllowedError') {
        console.info("[TTS] Autoplay blocked by browser. Click a speaker button to play.");
        ttsLock = false;
        updateSpeakingUI(false);
        currentAudioPlayer = null;
      }
    });
  }
}

function speakWithBrowserSynthesis(cleanText, targetLang) {
  if (!('speechSynthesis' in window)) {
    updateSpeakingUI(false);
    return;
  }

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(cleanText);
    const locale = LOCALE_MAP[targetLang] || "en-US";
    utterance.lang = locale;
    utterance.rate = 0.92;

    // Search for matching regional voice if available
    const voices = window.speechSynthesis.getVoices();
    const matchedVoice = voices.find(v => {
      const vLang = (v.lang || '').toLowerCase().replace('_', '-');
      const vName = (v.name || '').toLowerCase();
      return vLang.startsWith(targetLang) ||
             vLang.startsWith(locale.toLowerCase()) ||
             vName.includes('bengali') ||
             vName.includes('bangla') ||
             vName.includes('বাংলা') ||
             vName.includes('hindi') ||
             vName.includes('हिंदी');
    });

    if (matchedVoice) {
      utterance.voice = matchedVoice;
    }

    utterance.onend = () => {
      ttsLock = false; // Release the lock
      updateSpeakingUI(false);
    };
    utterance.onerror = (e) => {
      console.warn("Browser SpeechSynthesis error:", e);
      ttsLock = false; // Release on error too
      updateSpeakingUI(false);
    };

    window.speechSynthesis.speak(utterance);
  } catch (e) {
    console.warn("SpeechSynthesis exception:", e);
    updateSpeakingUI(false);
  }
}

function speakCurrentQuestion() {
  speakText(currentQuestionText, currentLang, { interrupt: true });
}

function speakOption(optionText, optionBtn = null) {
  speakText(optionText, currentLang, { interrupt: true, optionBtn });
}

function speakAdvisory() {
  speakText(currentAdvisoryText, currentLang, { interrupt: true });
}

function stopSpeech() {
  ttsLock = false; // Always release lock when stopping
  if (currentAudioPlayer) {
    try {
      currentAudioPlayer.pause();
      currentAudioPlayer.currentTime = 0;
    } catch (e) {}
    currentAudioPlayer = null;
  }
  if ('speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch (e) {}
  }
  updateSpeakingUI(false);
}

// ==========================================
// Audio Recording & Speech Recognition (STT)
// ==========================================

let activeSpeechRecognizer = null;
let audioContext = null;
let audioProcessor = null;
let pcmSamples = [];

function getActiveVoiceLocale() {
  return LOCALE_MAP[currentLang] || 'en-IN';
}

function initSpeechRecognition() {
  // Fresh instances created on demand in startVoiceInput for maximum stability
}

async function toggleVoiceInput() {
  if (isListening) {
    stopVoiceInput();
  } else {
    await startVoiceInput();
  }
}

async function startVoiceInput() {
  stopSpeech();
  const statusElem = document.getElementById("voiceStatus");
  statusElem.className = "voice-status";
  statusElem.innerText = "🎙️ Initializing microphone...";

  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

  // Primary Path: Native Web Speech API
  if (SpeechRecognition) {
    try {
      if (activeSpeechRecognizer) {
        try { activeSpeechRecognizer.abort(); } catch (e) {}
      }

      const recognizer = new SpeechRecognition();
      activeSpeechRecognizer = recognizer;

      recognizer.continuous = false; // Fast single-utterance recognition
      recognizer.interimResults = true; // Stream live transcript as user speaks
      recognizer.maxAlternatives = 1;
      recognizer.lang = getActiveVoiceLocale();

      recognizer.onstart = () => {
        isListening = true;
        document.getElementById("micBtn").classList.add("listening");
        document.getElementById("recordingBanner").style.display = "flex";
        document.getElementById("recordingText").innerText = `🎙️ Listening (${recognizer.lang})... Speak now!`;
        startRecordingTimer();
        statusElem.innerText = `🎙️ Microphone active (${recognizer.lang}). Speak your option or query...`;
      };

      recognizer.onresult = (event) => {
        let interim = "";
        let finalStr = "";

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          const item = event.results[i];
          if (item.isFinal) {
            finalStr += item[0].transcript;
          } else {
            interim += item[0].transcript;
          }
        }

        const liveText = (finalStr || interim).trim();
        if (liveText) {
          document.getElementById("userInput").value = liveText;
          document.getElementById("recordingText").innerText = `🗣️ Heard: "${liveText}"`;
        }

        if (finalStr.trim()) {
          const transcriptToProcess = finalStr.trim();
          stopVoiceInput();
          processSpokenTranscript(transcriptToProcess);
        }
      };

      recognizer.onerror = (event) => {
        console.warn("Speech recognition error:", event.error);
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          statusElem.className = "voice-status error";
          statusElem.innerText = "⚠️ Microphone permission blocked. Please click the camera/mic lock icon in your browser address bar to allow microphone access.";
          stopVoiceInput();
        } else if (event.error === 'no-speech') {
          statusElem.className = "voice-status";
          statusElem.innerText = "⚠️ No speech detected. Please click the mic and speak clearly.";
          stopVoiceInput();
        } else if (event.error === 'network' || event.error === 'audio-capture') {
          console.warn("Falling back to server-side Audio Recorder...");
          stopVoiceInput();
          startAudioRecorderFallback();
        } else {
          stopVoiceInput();
        }
      };

      recognizer.onend = () => {
        if (isListening) {
          stopVoiceInput();
        }
      };

      recognizer.start();
      return;
    } catch (err) {
      console.warn("Could not start Web Speech recognizer, using Audio Recorder fallback:", err);
    }
  }

  // Fallback Path: In-Browser Audio Recorder with Server STT
  await startAudioRecorderFallback();
}

async function startAudioRecorderFallback() {
  stopSpeech();
  const statusElem = document.getElementById("voiceStatus");
  statusElem.className = "voice-status";
  statusElem.innerText = "🎙️ Starting audio recorder...";

  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    statusElem.className = "voice-status error";
    statusElem.innerText = "⚠️ Microphone recording is not supported in this browser.";
    return;
  }

  try {
    mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    pcmSamples = [];

    // Use Web Audio API for PCM capture
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    audioContext = new AudioCtx({ sampleRate: 16000 });
    const source = audioContext.createMediaStreamSource(mediaStream);
    audioProcessor = audioContext.createScriptProcessor(4096, 1, 1);

    audioProcessor.onaudioprocess = (e) => {
      const channel = e.inputBuffer.getChannelData(0);
      pcmSamples.push(new Float32Array(channel));
    };

    source.connect(audioProcessor);
    audioProcessor.connect(audioContext.destination);

    isListening = true;
    document.getElementById("micBtn").classList.add("listening");
    document.getElementById("recordingBanner").style.display = "flex";
    document.getElementById("recordingText").innerText = "🎙️ Recording voice... Click 'Done / Transcribe' when finished.";
    startRecordingTimer();
    statusElem.innerText = "🎙️ Recording... Speak your query clearly, then click Done.";
  } catch (err) {
    console.warn("getUserMedia audio capture error:", err);
    statusElem.className = "voice-status error";
    statusElem.innerText = "⚠️ Microphone access was denied or no microphone found. Please allow microphone in browser settings.";
    stopVoiceInput();
  }
}

// Encode PCM Float32Array samples into standard 16kHz 16-bit Mono WAV Blob
function encodeWAV(samplesArrays, sampleRate = 16000) {
  let totalLength = 0;
  for (const arr of samplesArrays) totalLength += arr.length;
  const merged = new Float32Array(totalLength);
  let offset = 0;
  for (const arr of samplesArrays) {
    merged.set(arr, offset);
    offset += arr.length;
  }

  const buffer = new ArrayBuffer(44 + merged.length * 2);
  const view = new DataView(buffer);

  function writeString(view, offset, string) {
    for (let i = 0; i < string.length; i++) view.setUint8(offset + i, string.charCodeAt(i));
  }

  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + merged.length * 2, true);
  writeString(view, 8, 'WAVE');
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // Mono channel
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true); // 16 bits per sample
  writeString(view, 36, 'data');
  view.setUint32(40, merged.length * 2, true);

  let byteOffset = 44;
  for (let i = 0; i < merged.length; i++, byteOffset += 2) {
    const s = Math.max(-1, Math.min(1, merged[i]));
    view.setInt16(byteOffset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
  }

  return new Blob([view], { type: 'audio/wav' });
}

async function stopVoiceInput() {
  if (!isListening && !activeSpeechRecognizer && !mediaStream) return;
  isListening = false;
  clearTimeout(speechDebounceTimer);
  document.getElementById("micBtn").classList.remove("listening");
  document.getElementById("recordingBanner").style.display = "none";
  stopRecordingTimer();

  // Stop active speech recognition
  if (activeSpeechRecognizer) {
    try { activeSpeechRecognizer.stop(); } catch (e) {}
    activeSpeechRecognizer = null;
  }

  // If we were recording audio in fallback mode, encode and send to server
  if (pcmSamples && pcmSamples.length > 0 && audioContext) {
    const statusElem = document.getElementById("voiceStatus");
    statusElem.innerText = "⏳ Transcribing audio with regional speech engine...";

    try {
      const wavBlob = encodeWAV(pcmSamples, audioContext.sampleRate || 16000);
      pcmSamples = [];

      // Convert Blob to base64
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64Data = reader.result;
        try {
          const res = await fetch("/api/voice/transcribe", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              audioBase64: base64Data,
              lang: getActiveVoiceLocale()
            })
          });
          const data = await res.json();
          if (data.success && data.text) {
            document.getElementById("userInput").value = data.text;
            processSpokenTranscript(data.text);
          } else {
            statusElem.className = "voice-status error";
            statusElem.innerText = `⚠️ ${data.error || "Could not transcribe audio. Please tap options."}`;
          }
        } catch (postErr) {
          console.warn("STT server post error:", postErr);
        }
      };
      reader.readAsDataURL(wavBlob);
    } catch (encodeErr) {
      console.warn("WAV encoding error:", encodeErr);
    }
  }

  // Stop AudioContext & MediaStream
  if (audioProcessor) {
    try { audioProcessor.disconnect(); } catch (e) {}
    audioProcessor = null;
  }
  if (audioContext && audioContext.state !== 'closed') {
    try { audioContext.close(); } catch (e) {}
    audioContext = null;
  }
  if (mediaStream) {
    try { mediaStream.getTracks().forEach(t => t.stop()); } catch (e) {}
    mediaStream = null;
  }

  // Process input text if present
  const val = (document.getElementById("userInput").value || "").trim();
  if (val && !activeSpeechRecognizer) {
    processSpokenTranscript(val);
  }
}

function startRecordingTimer() {
  recordingSeconds = 0;
  const timerElem = document.getElementById("recordingTimer");
  if (timerElem) timerElem.innerText = "00:00";

  clearInterval(recordingTimerInterval);
  recordingTimerInterval = setInterval(() => {
    recordingSeconds++;
    const mins = String(Math.floor(recordingSeconds / 60)).padStart(2, '0');
    const secs = String(recordingSeconds % 60).padStart(2, '0');
    if (timerElem) timerElem.innerText = `${mins}:${secs}`;
  }, 1000);
}

function stopRecordingTimer() {
  clearInterval(recordingTimerInterval);
}
