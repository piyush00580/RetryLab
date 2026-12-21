import { Router } from 'express';
import {
  listScenarios,
  getScenario,
  createScenario,
  deleteScenario,
  listRuns,
} from '../controllers/scenarioController.js';
import { handleMockRequest } from '../controllers/mockController.js';
import { runSandbox } from '../controllers/sandboxController.js';

const router = Router();

router.get('/health', (req, res) => res.json({ status: 'ok' }));

router.get('/scenarios', listScenarios);
router.post('/scenarios', createScenario);
router.get('/scenarios/:id', getScenario);
router.delete('/scenarios/:id', deleteScenario);

router.get('/runs', listRuns);

router.all('/mock/:slug', handleMockRequest);

router.post('/sandbox/run', runSandbox);

export default router;
