import mongoose from 'mongoose';

const stepSchema = new mongoose.Schema(
  {
    statusCode: { type: Number, required: true, min: 100, max: 599 },
    delayMs: { type: Number, default: 0, min: 0 },
    retryAfterSec: { type: Number, min: 0 },
    expectedMinWaitMs: { type: Number, min: 0 },
    responseBody: { type: mongoose.Schema.Types.Mixed },
  },
  { _id: false }
);

const scenarioSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    slug: { type: String, required: true, unique: true, index: true },
    maxAttempts: { type: Number, default: 5, min: 1, max: 20 },
    toleranceMs: { type: Number, default: 150, min: 0 },
    steps: { type: [stepSchema], default: [] },
  },
  { timestamps: true }
);

export default mongoose.model('Scenario', scenarioSchema);
