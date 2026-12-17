const fs = require('fs');
const path = require('path');
const DecisionNode = require('../models/DecisionNode');
const { CropRecommendation, Irrigation, Fertilizer, DiseasePest, WeatherAdvisory } = require('../models/Knowledge');
const { getIsConnected } = require('../config/db');

// In-Memory Fallback & Translation Cache loaded from JSON files
let fallbackNodes = [];
let fallbackKB = {};
let fallbackTranslations = {};
let advisoryTranslations = {};

function loadJsonSafe(filePath, defaultVal) {
  try {
    if (fs.existsSync(filePath)) {
      return JSON.parse(fs.readFileSync(filePath, 'utf8'));
    }
  } catch (e) {
    console.warn(`[RuleEngine Warning] Could not load ${path.basename(filePath)}:`, e.message);
  }
  return defaultVal;
}

const knowledgeDir = path.join(__dirname, '..', 'knowledge');
fallbackNodes = loadJsonSafe(path.join(knowledgeDir, 'decision_tree_nodes.json'), []);
fallbackKB = loadJsonSafe(path.join(knowledgeDir, 'knowledge_base.json'), {});
fallbackTranslations = loadJsonSafe(path.join(knowledgeDir, 'translations.json'), {});
advisoryTranslations = loadJsonSafe(path.join(knowledgeDir, 'advisory_translations.json'), {});

// ==========================================
// Multilingual Advisory Dictionaries (en, bn, hi, mr, pa, ta, te)
// ==========================================

const ADVISORY_LABELS = {
  en: {
    cropRecTitle: (soil, season) => `🌱 Recommended Crops (${soil} - ${season} Season)`,
    recommendedCrops: "Recommended Crops",
    agronomicDetails: "Agronomic Details",
    diseaseTitle: (title) => `🐛 Diagnostic Advisory: ${title}`,
    symptoms: "Symptoms",
    cause: "Cause",
    treatmentPlan: "Treatment & Action Plan",
    fertTitle: (crop) => `🧪 Fertilizer Schedule for ${crop}`,
    npkRatio: "Recommended NPK Ratio",
    appTiming: "Application Timing",
    organicAlt: "Organic Bio-Fertilizer",
    irrTitle: (crop) => `💧 Irrigation Schedule for ${crop}`,
    waterSchedule: "Water Schedule",
    criticalStages: "Critical Irrigation Stages",
    waterSaving: "Best Water-Saving Practice",
    weatherTitle: (title) => `🌦️ Weather Advisory: ${title}`,
    precautionaryMeasures: "Farmer Precautionary Measures",
    generalGuidance: "Standard agricultural guidelines apply. Please ensure proper soil test and crop monitoring."
  },
  bn: {
    cropRecTitle: (soil, season) => `🌱 প্রস্তাবিত ফসল (${soil} - ${season} মরশুম)`,
    recommendedCrops: "প্রস্তাবিত ফসল",
    agronomicDetails: "কৃষিতাত্ত্বিক বিবরণ",
    diseaseTitle: (title) => `🐛 রোগ ও বালাই প্রতিকার নির্দেশিকা: ${title}`,
    symptoms: "লক্ষণ",
    cause: "কারণ",
    treatmentPlan: "চিকিৎসা ও দমন ব্যবস্থাপনা",
    fertTitle: (crop) => `🧪 ${crop} ফসলের সার প্রয়োগ নির্দেশিকা`,
    npkRatio: "সুপারিশকৃত এনপিকে (NPK) অনুপাত",
    appTiming: "সার প্রয়োগের সময় ও নিয়ম",
    organicAlt: "জৈব সার বিকল্প",
    irrTitle: (crop) => `💧 ${crop} ফসলের সেচ সূচী`,
    waterSchedule: "সেচ সূচী",
    criticalStages: "সেচের গুরুত্বপূর্ণ পর্যায়",
    waterSaving: "পানি সাশ্রয়ী পরামর্শ",
    weatherTitle: (title) => `🌦️ আবহাওয়া সতর্কবার্তা: ${title}`,
    precautionaryMeasures: "কৃষকদের জন্য আগাম সতর্কতা ও করণীয়",
    generalGuidance: "প্রমিত কৃষি নির্দেশিকা প্রযোজ্য। অনুগ্রহ করে উপযুক্ত মাটি পরীক্ষা ও ফসল পর্যবেক্ষণ নিশ্চিত করুন।"
  },
  hi: {
    cropRecTitle: (soil, season) => `🌱 अनुशंसित फसलें (${soil} - ${season} ऋतु)`,
    recommendedCrops: "अनुशंसित फसलें",
    agronomicDetails: "कृषि संबंधी विवरण",
    diseaseTitle: (title) => `🐛 रोग एवं कीट निदान सलाह: ${title}`,
    symptoms: "लक्षण",
    cause: "कारण",
    treatmentPlan: "उपचार एवं प्रबंधन योजना",
    fertTitle: (crop) => `🧪 ${crop} के लिए उर्वरक अनुसूची`,
    npkRatio: "अनुशंसित एनपीके (NPK) अनुपात",
    appTiming: "उर्वरक प्रयोग का समय",
    organicAlt: "जैविक खाद विकल्प",
    irrTitle: (crop) => `💧 ${crop} के लिए सिंचाई अनुसूची`,
    waterSchedule: "सिंचाई कार्यक्रम",
    criticalStages: "सिंचाई की महत्वपूर्ण अवस्थाएं",
    waterSaving: "जल संरक्षण उपाय",
    weatherTitle: (title) => `🌦️ मौसम चेतावनी: ${title}`,
    precautionaryMeasures: "किसानों के लिए आवश्यक सावधानियां",
    generalGuidance: "मानक कृषि दिशानिर्देश लागू होते हैं। कृपया उचित मिट्टी परीक्षण और फसल की निगरानी सुनिश्चित करें।"
  },
  mr: {
    cropRecTitle: (soil, season) => `🌱 शिफारस केलेली पिके (${soil} - ${season} हंगाम)`,
    recommendedCrops: "शिफारस केलेली पिके",
    agronomicDetails: "कृषी तपशील",
    diseaseTitle: (title) => `🐛 रोग व कीड निदान सल्ला: ${title}`,
    symptoms: "लक्षणे",
    cause: "कारण",
    treatmentPlan: "उपचार आणि व्यवस्थापन योजना",
    fertTitle: (crop) => `🧪 ${crop} पिकासाठी खत वेळापत्रक`,
    npkRatio: "शिफारस केलेले NPK प्रमाण",
    appTiming: "खत देण्याची वेळ",
    organicAlt: "सेंद्रिय खत पर्याय",
    irrTitle: (crop) => `💧 ${crop} पिकासाठी सिंचन वेळापत्रक`,
    waterSchedule: "पाण्याचे वेळापत्रक",
    criticalStages: "सिंचनाच्या महत्त्वाच्या अवस्था",
    waterSaving: "पाणी बचतीचा उत्तम उपाय",
    weatherTitle: (title) => `🌦️ हवामान सल्ला: ${title}`,
    precautionaryMeasures: "शेतकऱ्यांसाठी खबरदारीचे उपाय",
    generalGuidance: "मानक कृषी मार्गदर्शक तत्त्वे लागू आहेत. कृपया माती परीक्षण आणि पिकाची नियमित तपासणी करा."
  },
  pa: {
    cropRecTitle: (soil, season) => `🌱 ਸਿਫਾਰਸ਼ ਕੀਤੀਆਂ ਫਸਲਾਂ (${soil} - ${season} ਸੀਜ਼ਨ)`,
    recommendedCrops: "ਸਿਫਾਰਸ਼ ਕੀਤੀਆਂ ਫਸਲਾਂ",
    agronomicDetails: "ਖੇਤੀਬਾੜੀ ਵੇਰਵੇ",
    diseaseTitle: (title) => `🐛 ਰੋਗ ਅਤੇ ਕੀੜੇ ਨਿਦਾਨ ਸਲਾਹ: ${title}`,
    symptoms: "ਲੱਛਣ",
    cause: "ਕਾਰਨ",
    treatmentPlan: "ਇਲਾਜ ਅਤੇ ਪ੍ਰਬੰਧਨ ਯੋਜਨਾ",
    fertTitle: (crop) => `🧪 ${crop} ਲਈ ਖਾਦ ਸ਼ਡਿਊਲ`,
    npkRatio: "ਸਿਫਾਰਸ਼ ਕੀਤੀ NPK ਮਾਤਰਾ",
    appTiming: "ਖਾਦ ਪਾਉਣ ਦਾ ਸਮਾਂ",
    organicAlt: "ਜੈਵਿਕ ਖਾਦ ਵਿਕਲਪ",
    irrTitle: (crop) => `💧 ${crop} ਲਈ ਸਿੰਚਾਈ ਸ਼ਡਿਊਲ`,
    waterSchedule: "ਸਿੰਚਾਈ ਸਮਾਂ-ਸਾਰਣੀ",
    criticalStages: "ਸਿੰਚਾਈ ਦੀਆਂ ਮਹੱਤਵਪੂਰਨ ਅਵਸਥਾਵਾਂ",
    waterSaving: "ਪਾਣੀ ਬਚਾਉਣ ਦਾ ਤਰੀਕਾ",
    weatherTitle: (title) => `🌦️ ਮੌਸਮ ਸਲਾਹ: ${title}`,
    precautionaryMeasures: "ਕਿਸਾਨਾਂ ਲਈ ਸਾਵਧਾਨੀਆਂ",
    generalGuidance: "ਮਿਆਰੀ ਖੇਤੀਬਾੜੀ ਦਿਸ਼ਾ-ਨਿਰਦੇਸ਼ ਲਾਗੂ ਹੁੰਦੇ ਹਨ। ਕਿਰਪਾ ਕਰਕੇ ਮਿੱਟੀ ਦੀ ਜਾਂਚ ਅਤੇ ਫਸਲ ਦੀ ਨਿਗਰਾਨੀ ਯਕੀਨੀ ਬਣਾਓ।"
  },
  ta: {
    cropRecTitle: (soil, season) => `🌱 பரிந்துரைக்கப்பட்ட பயிர்கள் (${soil} - ${season} பருவம்)`,
    recommendedCrops: "பரிந்துரைக்கப்பட்ட பயிர்கள்",
    agronomicDetails: "வேளாண் விவரங்கள்",
    diseaseTitle: (title) => `🐛 நோய் மற்றும் பூச்சி ஆலோசனை: ${title}`,
    symptoms: "அறிகுறிகள்",
    cause: "காரணம்",
    treatmentPlan: "சிகிச்சை மற்றும் மேலாண்மை திட்டம்",
    fertTitle: (crop) => `🧪 ${crop} பயிருக்கான உர அட்டவணை`,
    npkRatio: "பரிந்துரைக்கப்பட்ட NPK அளவு",
    appTiming: "உரம் இடும் நேரம்",
    organicAlt: "இயற்கை உர மாற்று",
    irrTitle: (crop) => `💧 ${crop} பயிருக்கான பாசன அட்டவணை`,
    waterSchedule: "நீர்ப்பாசன அட்டவணை",
    criticalStages: "முக்கிய பாசன நிலைகள்",
    waterSaving: "சிறந்த நீர் சேமிப்பு முறை",
    weatherTitle: (title) => `🌦️ வானிலை ஆலோசனை: ${title}`,
    precautionaryMeasures: "விவசாயிகளுக்கான முன்னெச்சரிக்கை நடவடிக்கைகள்",
    generalGuidance: "நிலையான வேளாண் வழிகாட்டுதல்கள் பொருந்தும். மண் பரிசோதனை மற்றும் பயிர் கண்காணிப்பை உறுதி செய்யவும்."
  },
  te: {
    cropRecTitle: (soil, season) => `🌱 సిఫార్సు చేసిన పంటలు (${soil} - ${season} కాలం)`,
    recommendedCrops: "సిఫార్సు చేసిన పంటలు",
    agronomicDetails: "వ్యవసాయ వివరాలు",
    diseaseTitle: (title) => `🐛 తెగులు మరియు పురుగుల సలహా: ${title}`,
    symptoms: "లక్షణాలు",
    cause: "కారణం",
    treatmentPlan: "చికిత్స మరియు నివారణ చర్యలు",
    fertTitle: (crop) => `🧪 ${crop} పంటకు ఎరువుల షెడ్యూల్`,
    npkRatio: "సిఫార్సు చేసిన NPK నిష్పత్తి",
    appTiming: "ఎరువులు వేసే సమయం",
    organicAlt: "సేంద్రీయ ఎరువు ప్రత్యామ్నాయం",
    irrTitle: (crop) => `💧 ${crop} పంటకు నీటిపారుదల షెడ్యూల్`,
    waterSchedule: "నీటిపారుదల పట్టిక",
    criticalStages: "కీలక నీటిపారుదల దశలు",
    waterSaving: "ఉత్తమ నీటి ఆదా పద్ధతి",
    weatherTitle: (title) => `🌦️ వాతావరణ సలహా: ${title}`,
    precautionaryMeasures: "రైతులకు ముందస్తు జాగ్రత్తలు",
    generalGuidance: "ప్రామాణిక వ్యవసాయ మార్గదర్శకాలు వర్తిస్తాయి. దయచేసి సరైన మట్టి పరీక్ష మరియు పంట పర్యవేక్షణ చేయండి."
  }
};

const SOIL_NAMES = {
  clay: { en: "Clay Soil", bn: "কাদা মাটি", hi: "चिकनी मिट्टी", mr: "चिकण माती", pa: "ਚਿਕਣੀ ਮਿੱਟੀ", ta: "களிமண்", te: "బంకమన్ను నేల" },
  sandy: { en: "Sandy Soil", bn: "বেলে মাটি", hi: "बलुई मिट्टी", mr: "वाळूमय माती", pa: "ਰੇਤਲੀ ਮਿੱਟੀ", ta: "மணல் மண்", te: "ఇసుక నేల" },
  loamy: { en: "Loamy Soil", bn: "দোআঁশ মাটি", hi: "दोमट मिट्टी", mr: "दुमट माती", pa: "ਦੋਮਟ ਮਿੱਟੀ", ta: "வண்டல் கலந்த தோட்ட மண்", te: "ఒండ్రు నేల" },
  alluvial: { en: "Alluvial Soil", bn: "পলি মাটি", hi: "जलोढ़ मिट्टी", mr: "गाळाची माती", pa: "ਜਲੋੜ ਮਿੱਟੀ", ta: "ஆற்று வண்டல் மண்", te: "నది ఒండ్రు నేల" }
};

const SEASON_NAMES = {
  kharif: { en: "Kharif", bn: "খরিফ (বর্ষাকাল)", hi: "खरीफ", mr: "खरीप", pa: "ਸਾਉਣੀ (ਖਰੀਫ)", ta: "காரிஃப்", te: "ఖరీఫ్" },
  rabi: { en: "Rabi", bn: "রবি (শীতকাল)", hi: "रबी", mr: "रब्बी", pa: "ਹਾੜ੍ਹੀ (ਰਬੀ)", ta: "ரபி", te: "రబీ" },
  zaid: { en: "Zaid", bn: "জায়েদ (গ্রীষ্মকাল)", hi: "जायद", mr: "उन्हाळी (जायद)", pa: "ਜ਼ਾਇਦ", ta: "சாயித்", te: "జాయెద్" }
};

const CROP_TRANSLATIONS = {
  "Paddy (Rice)": { bn: "ধান (চাল)", hi: "धान (चावल)", mr: "भात", pa: "ਝੋਨਾ", ta: "நெல்", te: "వరి" },
  "Paddy Rice": { bn: "ধান", hi: "धान", mr: "भात", pa: "ਝੋਨਾ", ta: "நெல்", te: "వరి" },
  "Paddy": { bn: "ধান", hi: "धान", mr: "भात", pa: "ਝੋਨਾ", ta: "நெல்", te: "వరి" },
  "Rice": { bn: "ধান", hi: "धान", mr: "भात", pa: "ਝੋਨਾ", ta: "நெல்", te: "వరి" },
  "Jute": { bn: "পাট", hi: "जूट", mr: "ताग", pa: "ਪਟਸਨ", ta: "சணல்", te: "జనపనార" },
  "Sugarcane": { bn: "আখ", hi: "गन्ना", mr: "ऊस", pa: "ਗੰਨਾ", ta: "கரும்பு", te: "చెరకు" },
  "Wheat": { bn: "গম", hi: "गेहूं", mr: "गहू", pa: "ਕਣਕ", ta: "கோதுமை", te: "గోధుమ" },
  "Gram (Chickpea)": { bn: "ছোলা / বুট", hi: "चना", mr: "हरभरा", pa: "ਛੋਲੇ", ta: "கொண்டைக்கடலை", te: "శనగ" },
  "Gram": { bn: "ছোলা", hi: "चना", mr: "हरभरा", pa: "ਛੋਲੇ", ta: "கொண்டைக்கடலை", te: "శనగ" },
  "Mustard": { bn: "সরিষা", hi: "सरसों", mr: "मोहरी", pa: "ਸਰ੍ਹੋਂ", ta: "கடுகு", te: "ఆవాలు" },
  "Summer Paddy": { bn: "আউশ / গ্রীষ্মকালীন ধান", hi: "गर्मी का धान", mr: "उन्हाळी भात", pa: "ਗਰਮੀ ਦਾ ਝੋਨਾ", ta: "கோடை நெல்", te: "వేసవి వరి" },
  "Moong Dal": { bn: "মুগ ডাল", hi: "मूंग दाल", mr: "मूग", pa: "ਮੂੰਗੀ", ta: "பாசிப்பயறு", te: "పెసర" },
  "Sesame": { bn: "তিল", hi: "तिल", mr: "तीळ", pa: "ਤਿਲ", ta: "எள்", te: "నువ్వులు" },
  "Groundnut": { bn: "চিনাবাদাম", hi: "मूंगफली", mr: "भुईमूग", pa: "ਮੂੰਗਫਲੀ", ta: "நிலக்கடலை", te: "వేరుశనగ" },
  "Maize (Corn)": { bn: "ভুট্টা", hi: "मक्का", mr: "मका", pa: "ਮੱਕੀ", ta: "மக்காச்சோளம்", te: "మొక్కజొన్న" },
  "Maize": { bn: "ভুট্টা", hi: "मक्का", mr: "मका", pa: "ਮੱਕੀ", ta: "மக்காச்சோளம்", te: "మొక్కజొన్న" },
  "Pearl Millet (Bajra)": { bn: "বাজরা", hi: "बाजरा", mr: "बाजरी", pa: "ਬਾਜਰਾ", ta: "கம்பு", te: "సజ్జ" },
  "Barley": { bn: "বার্লি / যব", hi: "जौ", mr: "जव", pa: "ਜੌਂ", ta: "பார்லி", te: "బార్లీ" },
  "Potato (with heavy organic manure)": { bn: "আলু (প্রচুর জৈব সার সহ)", hi: "आलू (भरपूर जैविक खाद के साथ)", mr: "बटाटा (भरपूर सेंद्रिय खतासह)", pa: "ਆਲੂ (ਭਰਪੂਰ ਜੈਵਿਕ ਖਾਦ ਸਮੇਤ)", ta: "உருளைக்கிழங்கு (அதிக இயற்கை உரத்துடன்)", te: "బంగాళాదుంప (అధిక సేంద్రీయ ఎరువుతో)" },
  "Potato": { bn: "আলু", hi: "आलू", mr: "बटाटा", pa: "ਆਲੂ", ta: "உருளைக்கிழங்கு", te: "బంగాళాదుంప" },
  "Watermelon": { bn: "তরমুজ", hi: "तरबूज", mr: "कलिंगड", pa: "ਤਰਬੂਜ", ta: "தர்பூசணி", te: "పుచ్చకాయ" },
  "Muskmelon": { bn: "বাঙ্গি / ফুটি", hi: "खरबूजा", mr: "खरबूज", pa: "ਖਰਬੂਜਾ", ta: "முலாம்பழம்", te: "ఖర్బూజా" },
  "Cucumber": { bn: "শসা", hi: "खीरा", mr: "काकडी", pa: "ਖੀਰਾ", ta: "வெள்ளரி", te: "దోసకాయ" },
  "Cotton": { bn: "তুলা", hi: "कपास", mr: "कापूस", pa: "ਕਪਾਹ", ta: "பருத்தி", te: "పత్తి" },
  "Vegetables (Tomato, Brinjal)": { bn: "শাকসবজি (টমেটো, বেগুন)", hi: "सब्जियां (टमाटर, बैंगन)", mr: "भाज्या (टोमॅटो, वांगी)", pa: "ਸਬਜ਼ੀਆਂ (ਟਮਾਟਰ, ਬੈਂਗਣ)", ta: "காய்கறிகள் (தக்காளி, கத்திரி)", te: "కూరగాయలు (టమాటా, వంకాయ)" },
  "Vegetables (Tomato/Brinjal/Chilli)": { bn: "শাকসবজি (টমেটো/বেগুন/মরিচ)", hi: "सब्जियां (टमाटर/बैंगन/मिर्च)", mr: "भाज्या (टोमॅटो/वांगी/मिरची)", pa: "ਸਬਜ਼ੀਆਂ (ਟਮਾਟਰ/ਬੈਂਗਣ/ਮਿਰਚ)", ta: "காய்கறிகள் (தக்காளி/கத்திரி/மிளகாய்)", te: "కూరగాయలు (టమాటా/వంకాయ/మిరప)" },
  "Vegetables (Cabbage, Cauliflower)": { bn: "শীতকালীন সবজি (বাঁধাকপি, ফুলকপি)", hi: "सब्जियां (पत्तागोभी, फूलगोभी)", mr: "भाज्या (कोबी, फ्लॉवर)", pa: "ਸਬਜ਼ੀਆਂ (ਬੰਦਗੋਭੀ, ਫੁੱਲਗੋਭੀ)", ta: "காய்கறிகள் (முட்டைக்கோஸ், காலிஃபிளவர்)", te: "కూరగాయలు (క్యాబేజీ, కాలిఫ్లవర్)" },
  "General Vegetables": { bn: "শাকসবজি", hi: "सब्जियां", mr: "भाज्या", pa: "ਸਬਜ਼ੀਆਂ", ta: "காய்கறிகள்", te: "కూరగాయలు" },
  "Vegetables": { bn: "শাকসবজি", hi: "सब्जियां", mr: "भाज्या", pa: "ਸਬਜ਼ੀਆਂ", ta: "காய்கறிகள்", te: "కూరగాయలు" },
  "Lentils": { bn: "মসুর ডাল", hi: "मसूर दाल", mr: "मसूर", pa: "ਮਸਰ", ta: "மைசூர் பருப்பு", te: "కంది/మసూర్ పప్పు" },
  "Okra (Ladyfinger)": { bn: "ঢেঁড়শ", hi: "भिंडी", mr: "भेंडी", pa: "ਭਿੰਡੀ", ta: "வெண்டைக்காய்", te: "బెండకాయ" },
  "Cowpea": { bn: "বরবটি", hi: "लोबिया", mr: "चवळी", pa: "ਲੋਬੀਆ", ta: "காராமணி", te: "అలసందలు" },
  "Sunflower": { bn: "সূর্যমুখী", hi: "सूरजमुखी", mr: "सूर्यफूल", pa: "ਸੂਰਜਮੁਖੀ", ta: "சூரியகாந்தி", te: "పొద్దుతిరుగుడు" },
  "Pulse crops": { bn: "ডাল শস্য", hi: "दलहन फसलें", mr: "कडधान्ये", pa: "ਦਾਲਾਂ", ta: "பயறு வகைகள்", te: "పప్పు ధాన్యాలు" },
  "Summer Vegetables": { bn: "গ্রীষ্মকালীন শাকসবজি", hi: "ग्रीष्मकालीन सब्जियां", mr: "उन्हाळी भाज्या", pa: "ਗਰਮੀਆਂ ਦੀਆਂ ਸਬਜ਼ੀਆਂ", ta: "கோடைக் காய்கறிகள்", te: "వేసవి కూరగాయలు" }
};

// Exported for seedDatabase.js compatibility, backed by advisory_translations.json
const CROP_REC_DETAILS = advisoryTranslations.crop_recommendation || {};

// Helper to resolve localized string from Mongoose Map, plain object, or string
function getLocalizedText(objOrMap, lang = 'en') {
  if (!objOrMap) return '';
  if (typeof objOrMap === 'string') return objOrMap;

  let val;
  if (objOrMap instanceof Map) {
    val = objOrMap.get(lang) || objOrMap.get('en');
  } else if (typeof objOrMap === 'object') {
    val = objOrMap[lang] || objOrMap['en'] || Object.values(objOrMap)[0];
  }

  return val || '';
}

// Prefer localized entry from advisory_translations.json when DB field is missing or unlocalized English
function pickLocalizedField(dbMap, transObj, lang = 'en') {
  const fromTrans = transObj && (transObj[lang] || transObj['en']);
  if (lang !== 'en' && transObj && transObj[lang]) {
    return transObj[lang];
  }
  const fromDb = getLocalizedText(dbMap, lang);
  if (fromDb && (lang === 'en' || !transObj || fromDb !== transObj.en)) {
    return fromDb;
  }
  return fromTrans || fromDb || '';
}

function translateCropName(crop, lang = 'en') {
  if (!crop) return '';
  if (lang === 'en') return crop;
  const match = CROP_TRANSLATIONS[crop];
  if (match && match[lang]) return match[lang];
  return crop;
}

function translateCropList(cropsArray, lang = 'en') {
  if (!Array.isArray(cropsArray)) return '';
  return cropsArray.map(c => translateCropName(c, lang)).join(', ');
}

// Get node from MongoDB or fallback
async function getNode(nodeId) {
  if (getIsConnected()) {
    try {
      const node = await DecisionNode.findOne({ nodeId }).lean();
      if (node) return node;
    } catch (err) {
      console.warn(`[RuleEngine] MongoDB findOne failed for node ${nodeId}:`, err.message);
    }
  }
  return fallbackNodes.find(n => n.nodeId === nodeId) || null;
}

// Build response for an Advisory Node by querying MongoDB / Fallback KB + regional translations
async function buildAdvisory(node, sessionState, lang = 'en') {
  const category = sessionState.category || node.category;
  const labels = ADVISORY_LABELS[lang] || ADVISORY_LABELS['en'];
  let advisoryTitle = "Agricultural Advisory Guidance";
  let advisoryContent = "";
  let detailsObj = null;

  try {
    if (category === 'crop_recommendation') {
      const rawSoil = (sessionState.soilType || 'loamy').toLowerCase();
      const rawSeason = sessionState.season || 'Kharif';

      let seasonKey = 'Kharif';
      if (/rabi/i.test(rawSeason)) seasonKey = 'Rabi';
      else if (/zaid/i.test(rawSeason)) seasonKey = 'Zaid';

      const soilInfo = SOIL_NAMES[rawSoil] || { en: rawSoil };
      const soilLabel = soilInfo[lang] || soilInfo['en'];

      const seasonInfo = SEASON_NAMES[seasonKey.toLowerCase()] || { en: seasonKey };
      const seasonLabel = seasonInfo[lang] || seasonInfo['en'];

      advisoryTitle = labels.cropRecTitle(soilLabel, seasonLabel);

      let crops = [];
      const transDetailObj = CROP_REC_DETAILS[rawSoil] && CROP_REC_DETAILS[rawSoil][seasonKey];
      let agronomicDetails = transDetailObj ? (transDetailObj[lang] || transDetailObj['en']) : "";

      let rec = null;
      if (getIsConnected()) {
        rec = await CropRecommendation.findOne({ soilType: rawSoil, season: seasonKey }).lean();
      }

      if (rec && rec.recommendedCrops && rec.recommendedCrops.length > 0) {
        crops = rec.recommendedCrops;
        if (!agronomicDetails) {
          agronomicDetails = getLocalizedText(rec.details, lang);
        }
      } else if (fallbackKB.crop_recommendation && fallbackKB.crop_recommendation[rawSoil] && fallbackKB.crop_recommendation[rawSoil][seasonKey]) {
        const item = fallbackKB.crop_recommendation[rawSoil][seasonKey];
        crops = item.recommended_crops || [];
        if (!agronomicDetails) {
          agronomicDetails = item.details;
        }
      }

      const translatedCropsStr = translateCropList(crops, lang);
      advisoryContent = `**${labels.recommendedCrops}:** ${translatedCropsStr}\n\n**${labels.agronomicDetails}:** ${agronomicDetails}`;
      detailsObj = { recommendedCrops: crops, details: agronomicDetails };

    } else if (category === 'disease_pest') {
      const diseaseKey = sessionState.diseaseKey || 'Yellowing_Leaves_Remedy';
      const trans = (advisoryTranslations.disease_pest || {})[diseaseKey] || {};

      let item = null;
      if (getIsConnected()) {
        item = await DiseasePest.findOne({ diseaseKey }).lean();
      }

      let fallbackFound = null;
      if (!item) {
        if (fallbackKB.pest_management && fallbackKB.pest_management[diseaseKey]) {
          fallbackFound = fallbackKB.pest_management[diseaseKey];
        } else if (fallbackKB.disease_management && fallbackKB.disease_management[diseaseKey]) {
          fallbackFound = fallbackKB.disease_management[diseaseKey];
        } else if (diseaseKey === 'Yellowing_Leaves_Remedy' && fallbackKB.fertilizer_advisory) {
          fallbackFound = fallbackKB.fertilizer_advisory.Yellowing_Leaves_Remedy;
        }
      }

      if (item || fallbackFound || Object.keys(trans).length > 0) {
        const rawTitle = diseaseKey.replace(/_/g, ' ');
        const title = pickLocalizedField(item && item.title, trans.title, lang) || rawTitle;
        const symptoms = pickLocalizedField(item && item.symptoms, trans.symptoms, lang)
          || (fallbackFound && (fallbackFound.symptoms || fallbackFound.symptom)) || 'Reported symptoms';
        const cause = pickLocalizedField(item && item.cause, trans.cause, lang)
          || (fallbackFound && fallbackFound.cause) || 'Pathogen / Pest infestation';
        const management = pickLocalizedField(item && item.management, trans.management, lang)
          || (fallbackFound && (fallbackFound.management || fallbackFound.solution)) || 'Follow organic/chemical control measures.';

        advisoryTitle = labels.diseaseTitle(title);
        advisoryContent = `**${labels.symptoms}:** ${symptoms}\n\n**${labels.cause}:** ${cause}\n\n**${labels.treatmentPlan}:**\n${management}`;
        detailsObj = { title, symptoms, cause, management };
      }

    } else if (category === 'fertilizer') {
      const cropKey = sessionState.cropKey || 'Paddy';
      const cropNameLocalized = translateCropName(cropKey, lang);
      const trans = (advisoryTranslations.fertilizer_advisory || {})[cropKey] || {};

      let item = null;
      if (getIsConnected()) {
        item = await Fertilizer.findOne({ cropKey }).lean();
      }
      const f = (!item && fallbackKB.fertilizer_advisory) ? fallbackKB.fertilizer_advisory[cropKey] : null;

      if (item || f) {
        const npk = (item && item.npkRatio) || (f && f.NPK_ratio);
        const timing = pickLocalizedField(item && item.applicationTiming, trans.application_timing, lang) || (f && f.application_timing);
        const organic = pickLocalizedField(item && item.organicAlternative, trans.organic_alternative, lang) || (f && f.organic_alternative);

        advisoryTitle = labels.fertTitle(cropNameLocalized);
        advisoryContent = `**${labels.npkRatio}:** ${npk}\n\n**${labels.appTiming}:** ${timing}\n\n**${labels.organicAlt}:** ${organic}`;
        detailsObj = { npk, timing, organic };
      }

    } else if (category === 'irrigation') {
      const cropKey = sessionState.cropKey || 'Paddy';
      const cropNameLocalized = translateCropName(cropKey, lang);
      const trans = (advisoryTranslations.irrigation_management || {})[cropKey] || {};

      let item = null;
      if (getIsConnected()) {
        item = await Irrigation.findOne({ cropKey }).lean();
      }
      const i = (!item && fallbackKB.irrigation_management) ? fallbackKB.irrigation_management[cropKey] : null;

      if (item || i) {
        const sched = pickLocalizedField(item && item.schedule, trans.schedule, lang) || (i && i.schedule);
        const stages = pickLocalizedField(item && item.criticalStages, trans.critical_stages, lang) || (i && i.critical_stages);
        const advice = pickLocalizedField(item && item.advice, trans.advice, lang) || (i && i.advice);

        advisoryTitle = labels.irrTitle(cropNameLocalized);
        advisoryContent = `**${labels.waterSchedule}:** ${sched}\n\n**${labels.criticalStages}:** ${stages}\n\n**${labels.waterSaving}:** ${advice}`;
        detailsObj = { schedule: sched, criticalStages: stages, advice };
      }

    } else if (category === 'weather') {
      const weatherKey = sessionState.weatherKey || 'rain_advisory';
      const trans = (advisoryTranslations.weather_general || {})[weatherKey] || {};

      let item = null;
      if (getIsConnected()) {
        item = await WeatherAdvisory.findOne({ weatherKey }).lean();
      }
      const wAdv = (!item && fallbackKB.weather_general) ? fallbackKB.weather_general[weatherKey] : null;

      if (item || wAdv || Object.keys(trans).length > 0) {
        const fallbackTitle = weatherKey.replace(/_/g, ' ').toUpperCase();
        const rawTitle = pickLocalizedField(item && item.title, trans.title, lang) || fallbackTitle;
        const adv = pickLocalizedField(item && item.advisory, trans.advisory, lang) || wAdv;

        advisoryTitle = labels.weatherTitle(rawTitle);
        advisoryContent = `**${labels.precautionaryMeasures}:**\n${adv}`;
        detailsObj = { title: rawTitle, advisory: adv };
      }
    }
  } catch (err) {
    console.error('[RuleEngine] Error building advisory:', err);
  }

  if (!advisoryContent) {
    advisoryContent = labels.generalGuidance;
  }

  return {
    title: advisoryTitle,
    content: advisoryContent,
    details: detailsObj
  };
}

// Primary Decision Engine Methods
async function startSession(lang = 'en') {
  const rootNode = await getNode('start');
  if (!rootNode) {
    throw new Error('Start node not found');
  }

  const sessionState = {
    currentNodeId: 'start',
    category: null,
    stepHistory: ['start']
  };

  const localizedQuestion = getLocalizedText(rootNode.question, lang);
  const localizedOptions = (rootNode.options || []).map(opt => ({
    optionId: opt.optionId,
    text: getLocalizedText(opt.text, lang),
    nextNode: opt.nextNode,
    category: opt.category,
    filterKey: opt.filterKey,
    filterValue: opt.filterValue
  }));

  return {
    currentNodeId: 'start',
    category: 'root',
    stepNumber: 1,
    question: localizedQuestion,
    options: localizedOptions,
    isAdvisoryNode: false,
    sessionState,
    language: lang
  };
}

async function processNextStep({ selectedOptionId, sessionState = {}, lang = 'en' }) {
  let currentNodeId = sessionState.currentNodeId || 'start';
  const currentNode = await getNode(currentNodeId);

  if (!currentNode) {
    return startSession(lang);
  }

  // Find selected option
  const options = currentNode.options || [];
  const selectedOpt = options.find(o => o.optionId === selectedOptionId) ||
    options.find(o => getLocalizedText(o.text, lang).toLowerCase().includes((selectedOptionId || '').toLowerCase()));

  if (!selectedOpt) {
    return {
      currentNodeId,
      question: getLocalizedText(currentNode.question, lang),
      options: options.map(opt => ({
        optionId: opt.optionId,
        text: getLocalizedText(opt.text, lang),
        nextNode: opt.nextNode
      })),
      isAdvisoryNode: !!currentNode.isAdvisoryNode,
      sessionState,
      language: lang
    };
  }

  // Update session state with option filters
  if (selectedOpt.category) sessionState.category = selectedOpt.category;
  if (selectedOpt.filterKey && selectedOpt.filterValue) {
    sessionState[selectedOpt.filterKey] = selectedOpt.filterValue;
  }

  const nextNodeId = selectedOpt.nextNode;
  sessionState.currentNodeId = nextNodeId;
  if (!sessionState.stepHistory) sessionState.stepHistory = [];
  sessionState.stepHistory.push(nextNodeId);

  const nextNode = await getNode(nextNodeId);
  if (!nextNode) {
    throw new Error(`Target decision node '${nextNodeId}' not found.`);
  }

  const isAdvisory = !!nextNode.isAdvisoryNode || nextNodeId.startsWith('advisory_');

  let advisoryData = null;
  if (isAdvisory) {
    advisoryData = await buildAdvisory(nextNode, sessionState, lang);
  }

  const localizedQuestion = getLocalizedText(nextNode.question, lang);
  const localizedOptions = (nextNode.options || []).map(opt => ({
    optionId: opt.optionId,
    text: getLocalizedText(opt.text, lang),
    nextNode: opt.nextNode,
    category: opt.category,
    filterKey: opt.filterKey,
    filterValue: opt.filterValue
  }));

  return {
    currentNodeId: nextNodeId,
    category: sessionState.category || nextNode.category,
    stepNumber: nextNode.stepNumber || sessionState.stepHistory.length,
    question: localizedQuestion,
    options: localizedOptions,
    isAdvisoryNode: isAdvisory,
    advisoryData,
    sessionState,
    language: lang
  };
}

module.exports = {
  startSession,
  processNextStep,
  getNode,
  buildAdvisory,
  getLocalizedText,
  translateCropName,
  translateCropList,
  CROP_REC_DETAILS,
  CROP_TRANSLATIONS,
  SOIL_NAMES,
  SEASON_NAMES
};
