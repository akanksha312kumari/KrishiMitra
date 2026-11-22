const mongoose = require('mongoose');

const OptionSchema = new mongoose.Schema({
  optionId: { type: String, required: true },
  text: { type: Map, of: String, required: true },
  nextNode: { type: String, required: true },
  category: { type: String },
  filterKey: { type: String },
  filterValue: { type: String }
}, { _id: false });

const DecisionNodeSchema = new mongoose.Schema({
  nodeId: { type: String, required: true, unique: true, index: true },
  question: { type: Map, of: String, required: true },
  category: { type: String, required: true },
  stepNumber: { type: Number, default: 1 },
  options: [OptionSchema],
  isAdvisoryNode: { type: Boolean, default: false },
  advisoryCategory: { type: String }
}, { timestamps: true });

module.exports = mongoose.model('DecisionNode', DecisionNodeSchema);
