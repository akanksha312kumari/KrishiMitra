const assert = require('assert');
const { matchSpeechIntent } = require('../engine/nlpMatcher');

console.log("==================================================");
console.log("🧪 Testing KrishiMitra Multilingual Speech & Intent Matcher");
console.log("==================================================");

// Mock options for root node
const rootOptions = [
  { optionId: 'opt_disease', text: '🐛 পোকা ও রোগ দমন' },
  { optionId: 'opt_crop_rec', text: '🌱 ফসল নির্বাচন পরামর্শ' },
  { optionId: 'opt_fertilizer', text: '🧪 সার প্রয়োগ নির্দেশিকা' },
  { optionId: 'opt_irrigation', text: '💧 সেচ সূচী ও তথ্য' },
  { optionId: 'opt_weather', text: '🌦️ আবহাওয়া সতর্কবার্তা' }
];

// Test 1: English speech for disease
const m1 = matchSpeechIntent("my plant has a disease and pest infection", rootOptions);
assert.ok(m1 && m1.matchedOptionId === 'opt_disease', "Should match opt_disease for English");
console.log("✅ Passed English Pest & Disease test:", m1.matchedText);

// Test 2: English speech for fertilizer
const m2 = matchSpeechIntent("how much urea and fertilizer to apply", rootOptions);
assert.ok(m2 && m2.matchedOptionId === 'opt_fertilizer', "Should match opt_fertilizer for English");
console.log("✅ Passed English Fertilizer test:", m2.matchedText);

// Test 3: Bengali speech for fertilizer
const m3 = matchSpeechIntent("সারের মাত্রা এবং ইউরিয়া প্রয়োগ", rootOptions);
assert.ok(m3 && m3.matchedOptionId === 'opt_fertilizer', "Should match opt_fertilizer for Bengali");
console.log("✅ Passed Bengali Fertilizer test:", m3.matchedText);

// Test 4: Bengali speech for pest
const m4 = matchSpeechIntent("ফসলে মাজরা পোকার আক্রমণ", rootOptions);
assert.ok(m4 && m4.matchedOptionId === 'opt_disease', "Should match opt_disease for Bengali");
console.log("✅ Passed Bengali Pest test:", m4.matchedText);

// Test 5: Hindi speech for irrigation
const m5 = matchSpeechIntent("सिंचाई का सही समय और पानी की मात्रा", rootOptions);
assert.ok(m5 && m5.matchedOptionId === 'opt_irrigation', "Should match opt_irrigation for Hindi");
console.log("✅ Passed Hindi Irrigation test:", m5.matchedText);

// Test 6: Hindi speech for weather
const m6 = matchSpeechIntent("कल बारिश होगी या मौसम कैसा रहेगा", rootOptions);
assert.ok(m6 && m6.matchedOptionId === 'opt_weather', "Should match opt_weather for Hindi");
console.log("✅ Passed Hindi Weather test:", m6.matchedText);

// Test 7: Crop sub-options
const cropOptions = [
  { optionId: 'crop_paddy', text: 'ধান (Paddy)' },
  { optionId: 'crop_wheat', text: 'গম (Wheat)' },
  { optionId: 'crop_potato', text: 'আলু (Potato)' },
  { optionId: 'crop_mustard', text: 'সরিষা (Mustard)' }
];

const c1 = matchSpeechIntent("rice crop paddy field", cropOptions);
assert.ok(c1 && c1.matchedOptionId === 'crop_paddy', "Should match crop_paddy");
console.log("✅ Passed Crop Paddy match:", c1.matchedText);

const c2 = matchSpeechIntent("আলুর চাষ করছি", cropOptions);
assert.ok(c2 && c2.matchedOptionId === 'crop_potato', "Should match crop_potato for Bengali");
console.log("✅ Passed Crop Potato match:", c2.matchedText);

console.log("==================================================");
console.log("🎉 ALL MULTILINGUAL NLP SPEECH TESTS PASSED!");
console.log("==================================================");
