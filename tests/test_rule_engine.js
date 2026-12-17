const assert = require('assert');
const ruleEngine = require('../engine/ruleEngine');
const { connectDB } = require('../config/db');

async function runTests() {
  console.log("=========================================");
  console.log("🧪 Running KrishiMitra Rule Engine Tests");
  console.log("=========================================");

  await connectDB();

  // Test 1: Start Session
  console.log("\n[Test 1] Testing startSession('en')...");
  const session1 = await ruleEngine.startSession('en');
  assert.strictEqual(session1.currentNodeId, 'start', "Current node should be 'start'");
  assert.strictEqual(session1.options.length, 5, "Root node should have 5 options");
  console.log("✅ Passed! Question:", session1.question);

  // Test 2: Select Disease/Pest Branch
  console.log("\n[Test 2] Selecting 'opt_disease'...");
  const session2 = await ruleEngine.processNextStep({
    selectedOptionId: 'opt_disease',
    sessionState: session1.sessionState,
    lang: 'en'
  });
  assert.strictEqual(session2.currentNodeId, 'select_crop_disease', "Should navigate to 'select_crop_disease'");
  console.log("✅ Passed! Question:", session2.question);

  // Test 3: Select Paddy Crop
  console.log("\n[Test 3] Selecting 'crop_paddy'...");
  const session3 = await ruleEngine.processNextStep({
    selectedOptionId: 'crop_paddy',
    sessionState: session2.sessionState,
    lang: 'en'
  });
  assert.strictEqual(session3.currentNodeId, 'select_symptom_paddy', "Should navigate to 'select_symptom_paddy'");
  console.log("✅ Passed! Question:", session3.question);

  // Test 4: Select Symptom (Paddy Blast) -> Get Advisory
  console.log("\n[Test 4] Selecting 'sym_paddy_blast'...");
  const session4 = await ruleEngine.processNextStep({
    selectedOptionId: 'sym_paddy_blast',
    sessionState: session3.sessionState,
    lang: 'en'
  });
  assert.strictEqual(session4.isAdvisoryNode, true, "Node should be an advisory node");
  assert.ok(session4.advisoryData, "Advisory data should be present");
  assert.ok(session4.advisoryData.title, "Advisory title should be present");
  console.log("✅ Passed! Advisory Title:", session4.advisoryData.title);

  // Test 5: Soil + Season Crop Recommendation Flow
  console.log("\n[Test 5] Testing Crop Recommendation Flow...");
  const recStart = await ruleEngine.startSession('bn');
  const recSoil = await ruleEngine.processNextStep({
    selectedOptionId: 'opt_crop_rec',
    sessionState: recStart.sessionState,
    lang: 'bn'
  });
  assert.strictEqual(recSoil.currentNodeId, 'select_soil_type');

  const recSeason = await ruleEngine.processNextStep({
    selectedOptionId: 'soil_loamy',
    sessionState: recSoil.sessionState,
    lang: 'bn'
  });
  assert.strictEqual(recSeason.currentNodeId, 'select_season_loamy');

  const recFinal = await ruleEngine.processNextStep({
    selectedOptionId: 'loamy_k',
    sessionState: recSeason.sessionState,
    lang: 'bn'
  });
  assert.strictEqual(recFinal.isAdvisoryNode, true);
  assert.ok(recFinal.advisoryData);
  console.log("✅ Passed! Crop Advisory Title:", recFinal.advisoryData.title);

  // Test 6: Multilingual Advisory Verification (hi, bn, mr, pa, ta, te must NOT return English content)
  console.log("\n[Test 6] Testing Multilingual Advisories across all categories & languages...");
  const langsToCheck = ['hi', 'bn', 'mr', 'pa', 'ta', 'te'];
  for (const lang of langsToCheck) {
    // 6a: Disease - Yellowing_Leaves_Remedy (exact case from user screenshot)
    const dAdv = await ruleEngine.buildAdvisory({ category: 'disease_pest' }, { category: 'disease_pest', diseaseKey: 'Yellowing_Leaves_Remedy' }, lang);
    assert.ok(!dAdv.content.includes('Older leaves turning pale yellow'), `${lang} Yellowing_Leaves_Remedy leaked English symptoms`);
    assert.ok(!dAdv.content.includes('Nitrogen deficiency or root waterlogging'), `${lang} Yellowing_Leaves_Remedy leaked English cause`);
    assert.ok(!dAdv.content.includes('Foliar spray of 1% Urea solution'), `${lang} Yellowing_Leaves_Remedy leaked English management`);

    // 6b: Disease - Paddy_Blast
    const bAdv = await ruleEngine.buildAdvisory({ category: 'disease_pest' }, { category: 'disease_pest', diseaseKey: 'Paddy_Blast' }, lang);
    assert.ok(!bAdv.content.includes('Spindle-shaped brown spots'), `${lang} Paddy_Blast leaked English symptoms`);

    // 6c: Fertilizer - Paddy
    const fAdv = await ruleEngine.buildAdvisory({ category: 'fertilizer' }, { category: 'fertilizer', cropKey: 'Paddy' }, lang);
    assert.ok(!fAdv.content.includes('Full P & K as basal dose'), `${lang} Fertilizer leaked English timing`);

    // 6d: Irrigation - Wheat
    const iAdv = await ruleEngine.buildAdvisory({ category: 'irrigation' }, { category: 'irrigation', cropKey: 'Wheat' }, lang);
    assert.ok(!iAdv.content.includes('Requires 4 to 6 irrigations'), `${lang} Irrigation leaked English schedule`);

    // 6e: Weather - rain_advisory
    const wAdv = await ruleEngine.buildAdvisory({ category: 'weather' }, { category: 'weather', weatherKey: 'rain_advisory' }, lang);
    assert.ok(!wAdv.content.includes('Do not spray pesticides'), `${lang} Weather leaked English advisory`);

    // 6f: Crop Recommendation - alluvial + Zaid
    const cAdv = await ruleEngine.buildAdvisory({ category: 'crop_recommendation' }, { category: 'crop_recommendation', soilType: 'alluvial', season: 'Zaid' }, lang);
    assert.ok(!cAdv.content.includes('Maintains good tilth'), `${lang} CropRec leaked English details`);
    assert.ok(!cAdv.content.includes('Pulse crops'), `${lang} CropRec leaked English crop name`);
  }
  console.log("✅ Passed! All 6 non-English languages (hi, bn, mr, pa, ta, te) return localized advisories across all 5 categories.");

  console.log("\n=========================================");
  console.log("🎉 ALL RULE ENGINE TESTS PASSED CLEANLY!");
  console.log("=========================================");
  process.exit(0);
}

runTests().catch(err => {
  console.error("❌ Test Failed:", err);
  process.exit(1);
});
