import mongoose from 'mongoose';

const requestSchema = new mongoose.Schema(
  {
    attempt: { type: Number, required: true },
    method: { type: String, required: true },
    timestamp: { type: Date, required: true },
    gapMs: { type: Number, default: null },
    statusCode: { type: Number, required: true },
    retryAfterSec: { type: Number },
  },
  { _id: false }
);

const violationSchema = new mongoose.Schema(
  {
    attempt: { type: Number, required: true },
    type: {
      type: String,
      enum: ['IGNORED_RETRY_AFTER', 'PREMATURE_RETRY', 'EXCESSIVE_ATTEMPTS', 'DID_NOT_RECOVER'],
      required: true,
    },
    message: { type: String, required: true },
    expectedMs: { type: Number },
    actualMs: { type: Number },
  },
  { _id: false }
);

const testRunSchema = new mongoose.Schema(
  {
    scenarioId: { type: mongoose.Schema.Types.ObjectId, ref: 'Scenario', required: true, index: true },
    scenarioSlug: { type: String, required: true },
    label: { type: String, default: '' },
    currentStep: { type: Number, default: 0 },
    status: { type: String, enum: ['running', 'passed', 'failed'], default: 'running' },
    requests: { type: [requestSchema], default: [] },
    violations: { type: [violationSchema], default: [] },
  },
  { timestamps: true }
);

export default mongoose.model('TestRun', testRunSchema);
