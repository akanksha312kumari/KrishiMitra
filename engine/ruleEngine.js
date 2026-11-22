const fs = require('fs');
const path = require('path');
const DecisionNode = require('../models/DecisionNode');
const { CropRecommendation, Irrigation, Fertilizer, DiseasePest, WeatherAdvisory } = require('../models/Knowledge');
const { getIsConnected } = require('../config/db');

// In-Memory Fallback Cache loaded from JSON files
let fallbackNodes = [];
let fallbackKB = {};
let fallbackTranslations = {};

try {
  const nodesPath = path.join(__dirname, '..', 'knowledge', 'decision_tree_nodes.json');
  if (fs.existsSync(nodesPath)) {
    fallbackNodes = JSON.parse(fs.readFileSync(nodesPath, 'utf8'));
  }
  const kbPath = path.join(__dirname, '..', 'knowledge', 'knowledge_base.json');
  if (fs.existsSync(kbPath)) {
    fallbackKB = JSON.parse(fs.readFileSync(kbPath, 'utf8'));
  }
  const transPath = path.join(__dirname, '..', 'knowledge', 'translations.json');
  if (fs.existsSync(transPath)) {
    fallbackTranslations = JSON.parse(fs.readFileSync(transPath, 'utf8'));
  }
} catch (e) {
  console.warn('[RuleEngine Warning] Could not load fallback JSON files:', e.message);
}

// ==========================================
// Multilingual Advisory Dictionaries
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
  }
};

const SOIL_NAMES = {
  clay: { en: "Clay Soil", bn: "কাদা মাটি", hi: "चिकनी मिट्टी" },
  sandy: { en: "Sandy Soil", bn: "বেলে মাটি", hi: "बलुई मिट्टी" },
  loamy: { en: "Loamy Soil", bn: "দোআঁশ মাটি", hi: "दोमट मिट्टी" },
  alluvial: { en: "Alluvial Soil", bn: "পলি মাটি", hi: "जलोढ़ मिट्टी" }
};

const SEASON_NAMES = {
  kharif: { en: "Kharif", bn: "খরিফ (বর্ষাকাল)", hi: "खरीफ" },
  rabi: { en: "Rabi", bn: "রবি (শীতকাল)", hi: "रबी" },
  zaid: { en: "Zaid", bn: "জায়েদ (গ্রীষ্মকাল)", hi: "जायद" }
};

const CROP_TRANSLATIONS = {
  "Paddy (Rice)": { bn: "ধান (চাল)", hi: "धान (चावल)" },
  "Paddy Rice": { bn: "ধান", hi: "धान" },
  "Paddy": { bn: "ধান", hi: "धान" },
  "Rice": { bn: "ধান", hi: "धान" },
  "Jute": { bn: "পাট", hi: "जूट" },
  "Sugarcane": { bn: "আখ", hi: "गन्ना" },
  "Wheat": { bn: "গম", hi: "गेहूं" },
  "Gram (Chickpea)": { bn: "ছোলা / বুট", hi: "चना" },
  "Gram": { bn: "ছোলা", hi: "चना" },
  "Mustard": { bn: "সরিষা", hi: "सरसों" },
  "Summer Paddy": { bn: "আউশ / গ্রীষ্মকালীন ধান", hi: "गर्मी का धान" },
  "Moong Dal": { bn: "মুগ ডাল", hi: "मूंग दाल" },
  "Sesame": { bn: "তিল", hi: "तिल" },
  "Groundnut": { bn: "চিনাবাদাম", hi: "मूंगफली" },
  "Maize (Corn)": { bn: "ভুট্টা", hi: "मक्का" },
  "Maize": { bn: "ভুট্টা", hi: "मक्का" },
  "Pearl Millet (Bajra)": { bn: "বাজরা", hi: "बाजरा" },
  "Barley": { bn: "বার্লি / যব", hi: "जौ" },
  "Potato (with heavy organic manure)": { bn: "আলু (প্রচুর জৈব সার সহ)", hi: "आलू (भरपूर जैविक खाद के साथ)" },
  "Potato": { bn: "আলু", hi: "आलू" },
  "Watermelon": { bn: "তরমুজ", hi: "तरबूज" },
  "Muskmelon": { bn: "বাঙ্গি / ফুটি", hi: "खरबूजा" },
  "Cucumber": { bn: "শসা", hi: "खीरा" },
  "Cotton": { bn: "তুলা", hi: "कपास" },
  "Vegetables (Tomato, Brinjal)": { bn: "শাকসবজি (টমেটো, বেগুন)", hi: "सब्जियां (टमाटर, बैंगन)" },
  "Vegetables (Tomato/Brinjal/Chilli)": { bn: "শাকসবজি (টমেটো/বেগুন/মরিচ)", hi: "सब्जियां (टमाटर/बैंगन/मिर्च)" },
  "Vegetables (Cabbage, Cauliflower)": { bn: "শীতকালীন সবজি (বাঁধাকপি, ফুলকপি)", hi: "सब्जियां (पत्तागोभी, फूलगोभी)" },
  "Vegetables": { bn: "শাকসবজি", hi: "सब्जियां" },
  "Lentils": { bn: "মসুর ডাল", hi: "मसूर दाल" },
  "Okra (Ladyfinger)": { bn: "ঢেঁড়শ", hi: "भिंडी" },
  "Cowpea": { bn: "বরবটি", hi: "लोबिया" },
  "Sunflower": { bn: "সূর্যমুখী", hi: "सूरजमुखी" },
  "Pulse crops": { bn: "ডাল শস্য", hi: "दलहन फसलें" },
  "Summer Vegetables": { bn: "গ্রীষ্মকালীন শাকসবজি", hi: "ग्रीष्मकालीन सब्जियां" }
};

const CROP_REC_DETAILS = {
  clay: {
    Kharif: {
      en: "Clay soil holds water extremely well, making it ideal for water-intensive Kharif crops like Paddy Rice and Jute.",
      bn: "কাদা মাটির জল ধারণক্ষমতা অত্যন্ত বেশি, যা ধান ও পাটের মতো খরিফ ফসলের চাষের জন্য অত্যন্ত আদর্শ।",
      hi: "चिकनी मिट्टी में जल धारण क्षमता बहुत अच्छी होती है, जो धान और जूट जैसी खरीफ फसलों के लिए सर्वोत्तम है।"
    },
    Rabi: {
      en: "Clay soil retains winter residual moisture well for Wheat and Gram cultivation.",
      bn: "কাদা মাটি শীতকালে মাটির আর্দ্রতা ধরে রাখে, যা গম ও ছোলা চাষের জন্য অত্যন্ত উপযোগী।",
      hi: "चिकनी मिट्टी सर्दियों में नमी बनाए रखती है, जो गेहूं और चना की खेती के लिए उत्तम है।"
    },
    Zaid: {
      en: "Ensure proper irrigation schedule as dry clay soil can crack in extreme summer.",
      bn: "গ্রীষ্মকালে কাদা মাটি ফেটে যেতে পারে, তাই আউশ ধান ও তিলের জন্য নিয়মিত সেচ নিশ্চিত করুন।",
      hi: "गर्मियों में चिकनी मिट्टी में दरारें पड़ सकती हैं, इसलिए उचित सिंचाई व्यवस्था सुनिश्चित करें।"
    }
  },
  sandy: {
    Kharif: {
      en: "Sandy soil drains fast; ideal for root crops like Groundnut and drought-hardy millets.",
      bn: "বেলে মাটিতে দ্রুত জল নিষ্কাশন ঘটে; এটি চিনাবাদাম এবং ভুট্টা ও বাজরার মতো খরা-সহনশীল ফসলের জন্য আদর্শ।",
      hi: "बलुई मिट्टी में जल निकासी तेज होती है; यह मूंगफली और बाजरा जैसी फसलों के लिए उपयुक्त है।"
    },
    Rabi: {
      en: "Mustard thrives in sandy loam soil with moderate irrigation.",
      bn: "পরিমিত সেচের ব্যবস্থা থাকলে বেলে দোআঁশ মাটিতে সরিষা ও বার্লি খুব ভালো জন্মায়।",
      hi: "मध्यम सिंचाई के साथ बलुई दोमट मिट्टी में सरसों बहुत अच्छी तरह फलती-फूलती है।"
    },
    Zaid: {
      en: "Cucurbits and melons perform exceptionally well in sandy riverbed soils during summer.",
      bn: "গ্রীষ্মকালে চরের বেলে মাটিতে তরমুজ, বাঙ্গি ও শসা জাতীয় ফল অত্যন্ত লাভজনক ও ভালো ফলন দেয়।",
      hi: "गर्मियों में नदी के कछार वाली रेतीली मिट्टी में तरबूज, खरबूजा और खीरा बहुत बढ़िया पैदावार देते हैं।"
    }
  },
  loamy: {
    Kharif: {
      en: "Loamy soil is the most versatile soil with rich fertility and balanced aeration.",
      bn: "দোআঁশ মাটি সবচেয়ে উর্বর ও আদর্শ মাটি, যাতে সঠিক বায়ু চলাচল ও পুষ্টি থাকে এবং ধান ও সবজির দারুণ ফলন হয়।",
      hi: "दोमट मिट्टी सबसे उपजाऊ मानी जाती है, जिसमें उचित वायु संचार होता है और धान व मक्के की उत्कृष्ट पैदावार होती है।"
    },
    Rabi: {
      en: "Highly suitable for bumper wheat and potato production.",
      bn: "দোআঁশ মাটিতে গম, আলু ও সরিষার বাম্পার ফলন হয় এবং মাটির উর্বরতা দীর্ঘদিন অক্ষুণ্ণ থাকে।",
      hi: "गेहूं, आलू और सरसों की बंपर पैदावार के लिए दोमट मिट्टी सबसे उपयुक्त है।"
    },
    Zaid: {
      en: "Provides continuous moisture retention for fast-growing summer vegetables.",
      bn: "শসা, ঢেঁড়শ ও বরবটির মতো দ্রুত বর্ধনশীল গ্রীষ্মকালীন শাকসবজির জন্য চমৎকার আর্দ্রতা বজায় রাখে।",
      hi: "खीरा, भिंडी और सब्जियों के लिए आवश्यक नमी बनाए रखती है।"
    }
  },
  alluvial: {
    Kharif: {
      en: "Alluvial soil of river plains is highly fertile and rich in potash.",
      bn: "নদী অববাহিকার পলি মাটি পটাশ ও খনিজ সমৃদ্ধ এবং অত্যন্ত উর্বর, যা ধান ও পাটের জন্য সেরা।",
      hi: "नदियों द्वारा लाई गई जलोढ़ मिट्टी अत्यंत उपजाऊ और पोटाश से भरपूर होती है, जो धान व जूट के लिए सर्वोत्तम है।"
    },
    Rabi: {
      en: "Excellent yield potential for winter cereals and tubers.",
      bn: "শীতকালীন খাদ্যশস্য যেমন গম, সরিষা এবং আলু চাষের জন্য সর্বোচ্চ ফলন সম্ভাবনা প্রদান করে।",
      hi: "गेहूं, सरसों और आलू जैसी रबी फसलों के लिए सर्वाधिक उत्पादन क्षमता प्रदान करती है।"
    },
    Zaid: {
      en: "Maintains good tilth for short-duration summer crops.",
      bn: "স্বল্পমেয়াদী গ্রীষ্মকালীন ডাল শস্য, তিল এবং শাকসবজির জন্য মাটির উত্তম গঠন ও উর্বরতা বজায় রাখে।",
      hi: "अल्पकालिक ग्रीष्मकालीन दलहन, तिल और सब्जियों के लिए उत्तम मिट्टी संरचना बनाए रखती है।"
    }
  }
};

// Helper to translate text using map or fallback translation file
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

// Build response for an Advisory Node by querying MongoDB / Fallback KB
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

      // Normalized season key (Kharif, Rabi, Zaid)
      let seasonKey = 'Kharif';
      if (/rabi/i.test(rawSeason)) seasonKey = 'Rabi';
      else if (/zaid/i.test(rawSeason)) seasonKey = 'Zaid';

      // Localized Soil and Season labels
      const soilInfo = SOIL_NAMES[rawSoil] || { en: rawSoil, bn: rawSoil, hi: rawSoil };
      const soilLabel = soilInfo[lang] || soilInfo['en'];

      const seasonInfo = SEASON_NAMES[seasonKey.toLowerCase()] || { en: seasonKey, bn: seasonKey, hi: seasonKey };
      const seasonLabel = seasonInfo[lang] || seasonInfo['en'];

      // Localized Advisory Title
      advisoryTitle = labels.cropRecTitle(soilLabel, seasonLabel);

      // Get recommended crops and details
      let crops = [];
      let agronomicDetails = "";

      // 1. Check local comprehensive dictionary first for 100% regional accuracy
      if (CROP_REC_DETAILS[rawSoil] && CROP_REC_DETAILS[rawSoil][seasonKey]) {
        agronomicDetails = CROP_REC_DETAILS[rawSoil][seasonKey][lang] || CROP_REC_DETAILS[rawSoil][seasonKey]['en'];
      }

      // 2. Query MongoDB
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

      let item = null;
      if (getIsConnected()) {
        item = await DiseasePest.findOne({ diseaseKey }).lean();
      }

      if (item) {
        const title = getLocalizedText(item.title, lang) || diseaseKey.replace(/_/g, ' ');
        const symptoms = getLocalizedText(item.symptoms, lang);
        const cause = getLocalizedText(item.cause, lang);
        const management = getLocalizedText(item.management, lang);

        advisoryTitle = labels.diseaseTitle(title);
        advisoryContent = `**${labels.symptoms}:** ${symptoms}\n\n**${labels.cause}:** ${cause}\n\n**${labels.treatmentPlan}:**\n${management}`;
        detailsObj = { title, symptoms, cause, management };
      } else {
        let found = null;
        if (fallbackKB.pest_management && fallbackKB.pest_management[diseaseKey]) {
          found = fallbackKB.pest_management[diseaseKey];
        } else if (fallbackKB.disease_management && fallbackKB.disease_management[diseaseKey]) {
          found = fallbackKB.disease_management[diseaseKey];
        } else if (diseaseKey === 'Yellowing_Leaves_Remedy' && fallbackKB.fertilizer_advisory) {
          found = fallbackKB.fertilizer_advisory.Yellowing_Leaves_Remedy;
        }

        if (found) {
          const symptoms = found.symptoms || found.symptom || 'Reported symptoms';
          const cause = found.cause || 'Pathogen / Pest infestation';
          const management = found.management || found.solution || 'Follow organic/chemical control measures.';
          const rawTitle = diseaseKey.replace(/_/g, ' ');

          advisoryTitle = labels.diseaseTitle(rawTitle);
          advisoryContent = `**${labels.symptoms}:** ${symptoms}\n\n**${labels.cause}:** ${cause}\n\n**${labels.treatmentPlan}:**\n${management}`;
          detailsObj = { title: rawTitle, symptoms, cause, management };
        }
      }

    } else if (category === 'fertilizer') {
      const cropKey = sessionState.cropKey || 'Paddy';
      const cropNameLocalized = translateCropName(cropKey, lang);

      let item = null;
      if (getIsConnected()) {
        item = await Fertilizer.findOne({ cropKey }).lean();
      }

      if (item) {
        const npk = item.npkRatio;
        const timing = getLocalizedText(item.applicationTiming, lang);
        const organic = getLocalizedText(item.organicAlternative, lang);

        advisoryTitle = labels.fertTitle(cropNameLocalized);
        advisoryContent = `**${labels.npkRatio}:** ${npk}\n\n**${labels.appTiming}:** ${timing}\n\n**${labels.organicAlt}:** ${organic}`;
        detailsObj = { npk, timing, organic };
      } else if (fallbackKB.fertilizer_advisory && fallbackKB.fertilizer_advisory[cropKey]) {
        const f = fallbackKB.fertilizer_advisory[cropKey];
        advisoryTitle = labels.fertTitle(cropNameLocalized);
        advisoryContent = `**${labels.npkRatio}:** ${f.NPK_ratio}\n\n**${labels.appTiming}:** ${f.application_timing}\n\n**${labels.organicAlt}:** ${f.organic_alternative}`;
        detailsObj = { npk: f.NPK_ratio, timing: f.application_timing, organic: f.organic_alternative };
      }

    } else if (category === 'irrigation') {
      const cropKey = sessionState.cropKey || 'Paddy';
      const cropNameLocalized = translateCropName(cropKey, lang);

      let item = null;
      if (getIsConnected()) {
        item = await Irrigation.findOne({ cropKey }).lean();
      }

      if (item) {
        const sched = getLocalizedText(item.schedule, lang);
        const stages = getLocalizedText(item.criticalStages, lang);
        const advice = getLocalizedText(item.advice, lang);

        advisoryTitle = labels.irrTitle(cropNameLocalized);
        advisoryContent = `**${labels.waterSchedule}:** ${sched}\n\n**${labels.criticalStages}:** ${stages}\n\n**${labels.waterSaving}:** ${advice}`;
        detailsObj = { schedule: sched, criticalStages: stages, advice };
      } else if (fallbackKB.irrigation_management && fallbackKB.irrigation_management[cropKey]) {
        const i = fallbackKB.irrigation_management[cropKey];
        advisoryTitle = labels.irrTitle(cropNameLocalized);
        advisoryContent = `**${labels.waterSchedule}:** ${i.schedule}\n\n**${labels.criticalStages}:** ${i.critical_stages}\n\n**${labels.waterSaving}:** ${i.advice}`;
        detailsObj = { schedule: i.schedule, criticalStages: i.critical_stages, advice: i.advice };
      }

    } else if (category === 'weather') {
      const weatherKey = sessionState.weatherKey || 'rain_advisory';

      let item = null;
      if (getIsConnected()) {
        item = await WeatherAdvisory.findOne({ weatherKey }).lean();
      }

      if (item) {
        const rawTitle = getLocalizedText(item.title, lang) || weatherKey.toUpperCase();
        const adv = getLocalizedText(item.advisory, lang);

        advisoryTitle = labels.weatherTitle(rawTitle);
        advisoryContent = `**${labels.precautionaryMeasures}:**\n${adv}`;
        detailsObj = { title: rawTitle, advisory: adv };
      } else if (fallbackKB.weather_general && fallbackKB.weather_general[weatherKey]) {
        const adv = fallbackKB.weather_general[weatherKey];
        const rawTitle = weatherKey.replace(/_/g, ' ').toUpperCase();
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
  SOIL_NAMES,
  SEASON_NAMES
};
