/**
 * KrishiMitra Multilingual NLP & Translation Intent Matcher
 * Maps natural speech-to-text in English, Bengali, Hindi, etc.
 * to KrishiMitra decision tree nodes and options.
 */

const KEYWORD_MAP = {
  // --- Category / Root Options ---
  opt_disease: {
    category: 'disease_pest',
    priority: 10,
    en: ['disease', 'diseases', 'pest', 'pests', 'insect', 'insects', 'bug', 'bugs', 'borer', 'blast', 'blight', 'aphid', 'aphids', 'rot', 'yellow', 'yellowing', 'fungal', 'fungus', 'infection', 'sick', 'cure', 'remedy', 'remedies', 'pesticide', 'infestation', 'damage', 'poka', 'rog', 'pokamakor', 'majra', 'dhowsa', 'holud', 'kitpotongo'],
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

  // --- Crops ---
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

  // --- Soil Types ---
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

  // --- Seasons ---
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

  // --- Symptoms & Diseases ---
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

  // --- Weather Conditions ---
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

/**
 * Match spoken / typed text to current available options or full decision tree.
 */
function matchSpeechIntent(text, currentOptions = [], lang = 'en') {
  if (!text || typeof text !== 'string') return null;

  const cleanText = text.trim().toLowerCase();
  if (!cleanText) return null;

  // 1. Direct text match with current options
  for (const opt of currentOptions) {
    const optText = (opt.text || '').toLowerCase().replace(/^[^\w\u0980-\u09FF\u0900-\u097F]+/, '').trim();
    if (optText.length > 2 && (cleanText === optText || cleanText.includes(optText) || optText.includes(cleanText))) {
      return {
        matchedOptionId: opt.optionId,
        matchedText: opt.text,
        confidence: 0.98,
        matchType: 'direct_label'
      };
    }
  }

  // 2. Keyword & Cross-Lingual Semantic Matching against current options
  let bestMatch = null;
  let highestScore = 0;

  for (const opt of currentOptions) {
    const optId = opt.optionId;
    let score = 0;

    const mapping = KEYWORD_MAP[optId];
    if (mapping) {
      const priority = mapping.priority || 5;
      const allKeywords = [
        ...(mapping.en || []),
        ...(mapping.bn || []),
        ...(mapping.hi || [])
      ];

      for (const kw of allKeywords) {
        const lowerKw = kw.toLowerCase();
        if (cleanText === lowerKw) {
          score += (15 * priority);
        } else if (cleanText.includes(lowerKw)) {
          score += (8 * priority) + lowerKw.length;
        } else if (lowerKw.includes(cleanText) && cleanText.length > 3) {
          score += (4 * priority);
        }
      }
    }

    // Check season aliases for soil sub-nodes (e.g. loamy_k, season_kharif, etc.)
    if (optId.includes('kharif') || optId.endsWith('_k')) {
      const kWords = [...(KEYWORD_MAP.kharif.en), ...(KEYWORD_MAP.kharif.bn), ...(KEYWORD_MAP.kharif.hi)];
      for (const kw of kWords) {
        if (cleanText.includes(kw.toLowerCase())) score += 20;
      }
    } else if (optId.includes('rabi') || optId.endsWith('_r')) {
      const rWords = [...(KEYWORD_MAP.rabi.en), ...(KEYWORD_MAP.rabi.bn), ...(KEYWORD_MAP.rabi.hi)];
      for (const kw of rWords) {
        if (cleanText.includes(kw.toLowerCase())) score += 20;
      }
    } else if (optId.includes('zaid') || optId.endsWith('_z')) {
      const zWords = [...(KEYWORD_MAP.zaid.en), ...(KEYWORD_MAP.zaid.bn), ...(KEYWORD_MAP.zaid.hi)];
      for (const kw of zWords) {
        if (cleanText.includes(kw.toLowerCase())) score += 20;
      }
    }

    // Fertilizer and Irrigation crop aliases (fert_paddy, irr_paddy, etc.)
    if (optId.startsWith('fert_') || optId.startsWith('irr_')) {
      const cropKey = optId.replace(/^(fert_|irr_)/, '');
      const cropLookup = `crop_${cropKey.toLowerCase()}`;
      if (KEYWORD_MAP[cropLookup]) {
        const cWords = [...(KEYWORD_MAP[cropLookup].en || []), ...(KEYWORD_MAP[cropLookup].bn || []), ...(KEYWORD_MAP[cropLookup].hi || [])];
        for (const kw of cWords) {
          if (cleanText.includes(kw.toLowerCase())) score += 25;
        }
      }
    }

    if (score > highestScore) {
      highestScore = score;
      bestMatch = {
        matchedOptionId: opt.optionId,
        matchedText: opt.text,
        confidence: Math.min(0.99, 0.7 + (score / 100)),
        matchType: 'semantic_keyword'
      };
    }
  }

  if (bestMatch && highestScore >= 10) {
    return bestMatch;
  }

  // 3. Fallback: Generic single word intent
  if (cleanText.includes('crop') || cleanText.includes('ফসল') || cleanText.includes('ফসল পরামর্শ') || cleanText.includes('फसल')) {
    const optRec = currentOptions.find(o => o.optionId === 'opt_crop_rec');
    if (optRec) {
      return {
        matchedOptionId: optRec.optionId,
        matchedText: optRec.text,
        confidence: 0.8,
        matchType: 'generic_crop'
      };
    }
  }

  return null;
}

module.exports = {
  matchSpeechIntent,
  KEYWORD_MAP
};
