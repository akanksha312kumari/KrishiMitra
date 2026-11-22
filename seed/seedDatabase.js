const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const { connectDB, getIsConnected } = require('../config/db');
const DecisionNode = require('../models/DecisionNode');
const { CropRecommendation, Irrigation, Fertilizer, DiseasePest, WeatherAdvisory } = require('../models/Knowledge');
const { CROP_REC_DETAILS } = require('../engine/ruleEngine');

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

    // 2. Load Knowledge Base JSON
    const kbPath = path.join(__dirname, '..', 'knowledge', 'knowledge_base.json');
    if (fs.existsSync(kbPath)) {
      const kbData = JSON.parse(fs.readFileSync(kbPath, 'utf8'));

      // Seed Crop Recommendations
      await CropRecommendation.deleteMany({});
      const cropRecDocs = [];
      for (const [soilType, seasonObj] of Object.entries(kbData.crop_recommendation || {})) {
        for (const [season, data] of Object.entries(seasonObj)) {
          const sLower = soilType.toLowerCase();
          const bnDetail = (CROP_REC_DETAILS[sLower] && CROP_REC_DETAILS[sLower][season]) ? CROP_REC_DETAILS[sLower][season].bn : data.details;
          const hiDetail = (CROP_REC_DETAILS[sLower] && CROP_REC_DETAILS[sLower][season]) ? CROP_REC_DETAILS[sLower][season].hi : data.details;

          cropRecDocs.push({
            soilType: sLower,
            season,
            recommendedCrops: data.recommended_crops,
            details: {
              en: data.details,
              bn: bnDetail,
              hi: hiDetail
            }
          });
        }
      }
      await CropRecommendation.insertMany(cropRecDocs);
      console.log(`[Seeder] Seeded ${cropRecDocs.length} Crop Recommendation entries.`);

      // Seed Irrigation
      await Irrigation.deleteMany({});
      const irrDocs = [];
      for (const [cropKey, data] of Object.entries(kbData.irrigation_management || {})) {
        irrDocs.push({
          cropKey,
          cropName: { en: cropKey, bn: cropKey, hi: cropKey },
          schedule: { en: data.schedule, bn: data.schedule, hi: data.schedule },
          criticalStages: { en: data.critical_stages, bn: data.critical_stages, hi: data.critical_stages },
          advice: { en: data.advice, bn: data.advice, hi: data.advice }
        });
      }
      await Irrigation.insertMany(irrDocs);
      console.log(`[Seeder] Seeded ${irrDocs.length} Irrigation Management entries.`);

      // Seed Fertilizer
      await Fertilizer.deleteMany({});
      const fertDocs = [];
      for (const [cropKey, data] of Object.entries(kbData.fertilizer_advisory || {})) {
        if (cropKey.includes('_Remedy')) continue;
        fertDocs.push({
          cropKey,
          cropName: { en: cropKey, bn: cropKey, hi: cropKey },
          npkRatio: data.NPK_ratio,
          applicationTiming: { en: data.application_timing, bn: data.application_timing, hi: data.application_timing },
          organicAlternative: { en: data.organic_alternative, bn: data.organic_alternative, hi: data.organic_alternative }
        });
      }
      await Fertilizer.insertMany(fertDocs);
      console.log(`[Seeder] Seeded ${fertDocs.length} Fertilizer Advisory entries.`);

      // Seed Disease & Pest
      await DiseasePest.deleteMany({});
      const dpDocs = [];

      // Yellowing remedy
      if (kbData.fertilizer_advisory && kbData.fertilizer_advisory.Yellowing_Leaves_Remedy) {
        const y = kbData.fertilizer_advisory.Yellowing_Leaves_Remedy;
        dpDocs.push({
          diseaseKey: 'Yellowing_Leaves_Remedy',
          category: 'disease',
          cropKey: 'General',
          symptomKey: 'Yellowing',
          title: { en: 'Yellowing Leaves Remedy', bn: 'পাতা হলুদ হওয়া প্রতিকার', hi: 'पत्तियों का पीलापन उपचार' },
          symptoms: { en: y.symptom, bn: y.symptom, hi: y.symptom },
          cause: { en: y.cause, bn: y.cause, hi: y.cause },
          management: { en: y.solution, bn: y.solution, hi: y.solution }
        });
      }

      for (const [pestKey, data] of Object.entries(kbData.pest_management || {})) {
        dpDocs.push({
          diseaseKey: pestKey,
          category: 'pest',
          cropKey: (data.target_crops || [])[0] || 'General',
          symptomKey: pestKey,
          title: { en: pestKey.replace(/_/g, ' '), bn: pestKey.replace(/_/g, ' '), hi: pestKey.replace(/_/g, ' ') },
          symptoms: { en: data.symptoms, bn: data.symptoms, hi: data.symptoms },
          cause: { en: 'Insect Pest Attack', bn: 'কীটপতঙ্গের আক্রমণ', hi: 'कीट का हमला' },
          management: { en: data.management, bn: data.management, hi: data.management }
        });
      }

      for (const [disKey, data] of Object.entries(kbData.disease_management || {})) {
        dpDocs.push({
          diseaseKey: disKey,
          category: 'disease',
          cropKey: disKey.split('_')[0] || 'General',
          symptomKey: disKey,
          title: { en: disKey.replace(/_/g, ' '), bn: disKey.replace(/_/g, ' '), hi: disKey.replace(/_/g, ' ') },
          symptoms: { en: data.symptoms, bn: data.symptoms, hi: data.symptoms },
          cause: { en: data.cause || 'Fungal pathogen', bn: data.cause || 'ছত্রাকজনিত রোগ', hi: data.cause || 'कवक रोग' },
          management: { en: data.management, bn: data.management, hi: data.management }
        });
      }

      await DiseasePest.insertMany(dpDocs);
      console.log(`[Seeder] Seeded ${dpDocs.length} Disease & Pest entries.`);

      // Seed Weather Advisory
      await WeatherAdvisory.deleteMany({});
      const weatherDocs = [];
      for (const [weatherKey, advText] of Object.entries(kbData.weather_general || {})) {
        weatherDocs.push({
          weatherKey,
          title: { en: weatherKey.replace(/_/g, ' ').toUpperCase(), bn: weatherKey.replace(/_/g, ' '), hi: weatherKey.replace(/_/g, ' ') },
          advisory: { en: advText, bn: advText, hi: advText }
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
