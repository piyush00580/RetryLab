import { z } from 'zod';
import { nanoid } from 'nanoid';
import Scenario from '../models/Scenario.js';
import TestRun from '../models/TestRun.js';

const stepSchema = z.object({
  statusCode: z.number().int().min(100).max(599),
  delayMs: z.number().int().min(0).default(0),
  retryAfterSec: z.number().min(0).optional(),
  expectedMinWaitMs: z.number().int().min(0).optional(),
  responseBody: z.any().optional(),
});

const scenarioSchema = z.object({
  name: z.string().trim().min(1),
  description: z.string().default(''),
  maxAttempts: z.number().int().min(1).max(20).default(5),
  toleranceMs: z.number().int().min(0).default(150),
  steps: z.array(stepSchema).min(1),
});

export async function listScenarios(req, res) {
  const scenarios = await Scenario.find().sort({ createdAt: -1 });
  res.json(scenarios);
}

export async function getScenario(req, res) {
  const scenario = await Scenario.findById(req.params.id);
  if (!scenario) return res.status(404).json({ error: 'Scenario not found' });

  const runs = await TestRun.find({ scenarioId: scenario._id }).sort({ createdAt: -1 });
  res.json({ scenario, runs });
}

export async function createScenario(req, res) {
  const data = scenarioSchema.parse(req.body);
  const scenario = await Scenario.create({ ...data, slug: nanoid(8) });
  res.status(201).json(scenario);
}

export async function deleteScenario(req, res) {
  const scenario = await Scenario.findByIdAndDelete(req.params.id);
  if (!scenario) return res.status(404).json({ error: 'Scenario not found' });

  await TestRun.deleteMany({ scenarioId: scenario._id });
  res.status(204).end();
}

export async function listRuns(req, res) {
  const runs = await TestRun.find()
    .sort({ createdAt: -1 })
    .limit(30)
    .populate('scenarioId', 'name slug');
  res.json(runs);
}
