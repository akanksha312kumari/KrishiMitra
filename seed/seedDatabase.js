const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const { connectDB, getIsConnected } = require('../config/db');
const DecisionNode = require('../models/DecisionNode');
const { CropRecommendation, Irrigation, Fertilizer, DiseasePest, WeatherAdvisory } = require('../models/Knowledge');
const { CROP_REC_DETAILS, CROP_TRANSLATIONS } = require('../engine/ruleEngine');

const LANGS = ['en', 'bn', 'hi', 'mr', 'pa', 'ta', 'te'];

function buildLangMap(transObj, fallbackEn) {
  const map = {};
  for (const l of LANGS) {
    map[l] = (transObj && transObj[l]) || fallbackEn;
  }
  return map;
}

function buildCropNameMap(cropKey) {
  const trans = CROP_TRANSLATIONS[cropKey] || {};
  const map = { en: cropKey };
  for (const l of LANGS) {
    if (l !== 'en') map[l] = trans[l] || cropKey;
  }
  return map;
}

async function seedDatabase() {
  console.log('[Seeder] Starting MongoDB database seed process...');
  await connectDB();

  if (!getIsConnected()) {
    console.warn('[Seeder Warning] Cannot seed MongoDB as connection is not active.');
    return;
  }

  try {
    // 1. Seed Decision Nodes
    const nodesPath = path.join(__dirname, '..', 'knowledge', 'decision_tree_nodes.json');
    if (fs.existsSync(nodesPath)) {
      const nodesData = JSON.parse(fs.readFileSync(nodesPath, 'utf8'));
      await DecisionNode.deleteMany({});
      await DecisionNode.insertMany(nodesData);
      console.log(`[Seeder] Successfully seeded ${nodesData.length} Decision Tree Nodes into MongoDB.`);
    }

    // 2. Load Knowledge Base JSON & Advisory Translations JSON
    const kbPath = path.join(__dirname, '..', 'knowledge', 'knowledge_base.json');
    const transPath = path.join(__dirname, '..', 'knowledge', 'advisory_translations.json');
    const advTrans = fs.existsSync(transPath) ? JSON.parse(fs.readFileSync(transPath, 'utf8')) : {};

    if (fs.existsSync(kbPath)) {
      const kbData = JSON.parse(fs.readFileSync(kbPath, 'utf8'));

      // Seed Crop Recommendations
      await CropRecommendation.deleteMany({});
      const cropRecDocs = [];
      for (const [soilType, seasonObj] of Object.entries(kbData.crop_recommendation || {})) {
        for (const [season, data] of Object.entries(seasonObj)) {
          const sLower = soilType.toLowerCase();
          const detailTrans = CROP_REC_DETAILS[sLower] && CROP_REC_DETAILS[sLower][season];

          cropRecDocs.push({
            soilType: sLower,
            season,
            recommendedCrops: data.recommended_crops,
            details: buildLangMap(detailTrans, data.details)
          });
        }
      }
      await CropRecommendation.insertMany(cropRecDocs);
      console.log(`[Seeder] Seeded ${cropRecDocs.length} Crop Recommendation entries.`);

      // Seed Irrigation
      await Irrigation.deleteMany({});
      const irrDocs = [];
      const irrTransMap = advTrans.irrigation_management || {};
      for (const [cropKey, data] of Object.entries(kbData.irrigation_management || {})) {
        const t = irrTransMap[cropKey] || {};
        irrDocs.push({
          cropKey,
          cropName: buildCropNameMap(cropKey),
          schedule: buildLangMap(t.schedule, data.schedule),
          criticalStages: buildLangMap(t.critical_stages, data.critical_stages),
          advice: buildLangMap(t.advice, data.advice)
        });
      }
      await Irrigation.insertMany(irrDocs);
      console.log(`[Seeder] Seeded ${irrDocs.length} Irrigation Management entries.`);

      // Seed Fertilizer
      await Fertilizer.deleteMany({});
      const fertDocs = [];
      const fertTransMap = advTrans.fertilizer_advisory || {};
      for (const [cropKey, data] of Object.entries(kbData.fertilizer_advisory || {})) {
        if (cropKey.includes('_Remedy')) continue;
        const t = fertTransMap[cropKey] || {};
        fertDocs.push({
          cropKey,
          cropName: buildCropNameMap(cropKey),
          npkRatio: data.NPK_ratio,
          applicationTiming: buildLangMap(t.application_timing, data.application_timing),
          organicAlternative: buildLangMap(t.organic_alternative, data.organic_alternative)
        });
      }
      await Fertilizer.insertMany(fertDocs);
      console.log(`[Seeder] Seeded ${fertDocs.length} Fertilizer Advisory entries.`);

      // Seed Disease & Pest
      await DiseasePest.deleteMany({});
      const dpDocs = [];
      const dpTransMap = advTrans.disease_pest || {};

      if (kbData.fertilizer_advisory && kbData.fertilizer_advisory.Yellowing_Leaves_Remedy) {
        const y = kbData.fertilizer_advisory.Yellowing_Leaves_Remedy;
        const t = dpTransMap.Yellowing_Leaves_Remedy || {};
        dpDocs.push({
          diseaseKey: 'Yellowing_Leaves_Remedy',
          category: 'disease',
          cropKey: 'General',
          symptomKey: 'Yellowing',
          title: buildLangMap(t.title, 'Yellowing Leaves Remedy'),
          symptoms: buildLangMap(t.symptoms, y.symptom),
          cause: buildLangMap(t.cause, y.cause),
          management: buildLangMap(t.management, y.solution)
        });
      }

      for (const [pestKey, data] of Object.entries(kbData.pest_management || {})) {
        const t = dpTransMap[pestKey] || {};
        dpDocs.push({
          diseaseKey: pestKey,
          category: 'pest',
          cropKey: (data.target_crops || [])[0] || 'General',
          symptomKey: pestKey,
          title: buildLangMap(t.title, pestKey.replace(/_/g, ' ')),
          symptoms: buildLangMap(t.symptoms, data.symptoms),
          cause: buildLangMap(t.cause, 'Insect Pest Attack'),
          management: buildLangMap(t.management, data.management)
        });
      }

      for (const [disKey, data] of Object.entries(kbData.disease_management || {})) {
        const t = dpTransMap[disKey] || {};
        dpDocs.push({
          diseaseKey: disKey,
          category: 'disease',
          cropKey: disKey.split('_')[0] || 'General',
          symptomKey: disKey,
          title: buildLangMap(t.title, disKey.replace(/_/g, ' ')),
          symptoms: buildLangMap(t.symptoms, data.symptoms),
          cause: buildLangMap(t.cause, data.cause || 'Fungal pathogen'),
          management: buildLangMap(t.management, data.management)
        });
      }

      await DiseasePest.insertMany(dpDocs);
      console.log(`[Seeder] Seeded ${dpDocs.length} Disease & Pest entries.`);

      // Seed Weather Advisory
      await WeatherAdvisory.deleteMany({});
      const weatherDocs = [];
      const wTransMap = advTrans.weather_general || {};
      for (const [weatherKey, advText] of Object.entries(kbData.weather_general || {})) {
        const t = wTransMap[weatherKey] || {};
        weatherDocs.push({
          weatherKey,
          title: buildLangMap(t.title, weatherKey.replace(/_/g, ' ').toUpperCase()),
          advisory: buildLangMap(t.advisory, advText)
        });
      }
      await WeatherAdvisory.insertMany(weatherDocs);
      console.log(`[Seeder] Seeded ${weatherDocs.length} Weather Advisory entries.`);
    }

    console.log('[Seeder] Seeding completed successfully!');
  } catch (err) {
    console.error('[Seeder Error]', err);
  }
}

if (require.main === module) {
  seedDatabase().then(() => mongoose.connection.close());
}

module.exports = seedDatabase;
