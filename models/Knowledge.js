const mongoose = require('mongoose');

// Crop Recommendation Schema (Soil + Season)
const CropRecommendationSchema = new mongoose.Schema({
  soilType: { type: String, required: true, index: true },
  season: { type: String, required: true, index: true },
  recommendedCrops: [{ type: String }],
  details: { type: Map, of: String }
}, { timestamps: true });

// Irrigation Management Schema
const IrrigationSchema = new mongoose.Schema({
  cropKey: { type: String, required: true, unique: true, index: true },
  cropName: { type: Map, of: String },
  schedule: { type: Map, of: String },
  criticalStages: { type: Map, of: String },
  advice: { type: Map, of: String }
}, { timestamps: true });

// Fertilizer Advisory Schema
const FertilizerSchema = new mongoose.Schema({
  cropKey: { type: String, required: true, unique: true, index: true },
  cropName: { type: Map, of: String },
  npkRatio: { type: String },
  applicationTiming: { type: Map, of: String },
  organicAlternative: { type: Map, of: String }
}, { timestamps: true });

// Disease & Pest Management Schema
const DiseasePestSchema = new mongoose.Schema({
  diseaseKey: { type: String, required: true, unique: true, index: true },
  category: { type: String, enum: ['disease', 'pest'], required: true },
  cropKey: { type: String, required: true, index: true },
  symptomKey: { type: String, required: true, index: true },
  title: { type: Map, of: String },
  symptoms: { type: Map, of: String },
  cause: { type: Map, of: String },
  management: { type: Map, of: String }
}, { timestamps: true });

// Weather Advisory Schema
const WeatherAdvisorySchema = new mongoose.Schema({
  weatherKey: { type: String, required: true, unique: true, index: true },
  title: { type: Map, of: String },
  advisory: { type: Map, of: String }
}, { timestamps: true });

module.exports = {
  CropRecommendation: mongoose.model('CropRecommendation', CropRecommendationSchema),
  Irrigation: mongoose.model('Irrigation', IrrigationSchema),
  Fertilizer: mongoose.model('Fertilizer', FertilizerSchema),
  DiseasePest: mongoose.model('DiseasePest', DiseasePestSchema),
  WeatherAdvisory: mongoose.model('WeatherAdvisory', WeatherAdvisorySchema)
};
