/**
 * Fixed-seed probe (seed 1): does the weather forecast change a decision value
 * on the public path (harvest frost gate, sugar-beet multi-day horizon)?
 *
 * Run: bun prompt_results/agent-extra-readiness/information/forecast-skill-auditor-farmer/probes/probe-decision-effect.seed1.ts
 */
import {
  forwardHarvestForecastMinC,
} from '../../../../../src/farmbench/tools/harvest-gates.ts';
import { frostHarvestGate } from '../../../../../src/farmbench/engine/weather.ts';

const seed = '1';
const coldest = forwardHarvestForecastMinC(seed, 1, 365);
const gated = frostHarvestGate({ cropId: 'sugar_beet', forecastMinC: coldest });
const cleared = frostHarvestGate({ cropId: 'sugar_beet', forecastMinC: 10 });
console.log(
  JSON.stringify(
    {
      seed,
      issuedDay: 1,
      forwardHarvestForecastMinC: coldest,
      sugarBeetGate: gated,
      controlGateAt10C: cleared,
    },
    null,
    2,
  ),
);
