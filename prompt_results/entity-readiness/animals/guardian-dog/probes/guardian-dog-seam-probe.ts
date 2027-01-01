/** Fixed-seed guardian-dog predation seam probe (post-fix, 2026-12-30). */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import {
  assignGuardian,
  assignedGuardianReduction,
  predationRisk,
  registerPredation,
} from '../../../../../src/farmbench/engine/predation.ts';
import { buildStartingState } from '../../../../../src/farmbench/engine/scenario.ts';
import { performSpeciesChore } from '../../../../../src/farmbench/engine/species-husbandry.ts';
import { buyLivestock } from '../../../../../src/farmbench/tools/livestock/registry-livestock-sales.ts';

const catalog = await loadCatalogBundle();
const SEED = 'animals-guardian-dog';

function riskForDogHead(dogHead: number): Record<string, unknown> {
  const sheepBuy = buyLivestock(
    buildStartingState(catalog),
    { species: 'sheep', head: 8 },
    { catalog },
  );
  if (sheepBuy.code !== 'OK') throw new Error(sheepBuy.code);
  const sheepId = (sheepBuy.data as { herdId: string }).herdId;
  const sheepRegistered = registerPredation(sheepBuy.state, sheepId);
  if (!sheepRegistered.ok) throw new Error('sheep register failed');
  let state = sheepRegistered.state;
  const before = predationRisk(
    SEED,
    state.livestock.find((herd) => herd.id === sheepId)!,
    state.clock,
    state,
  );
  if (dogHead === 0) {
    return { dogHead, before, after: before, reduction: 0 };
  }
  const dogBuy = buyLivestock(
    state,
    { species: 'guardian_dog', head: dogHead, housing: 'confined' },
    { catalog },
  );
  if (dogBuy.code !== 'OK') throw new Error(dogBuy.code);
  state = dogBuy.state;
  const dogId = (dogBuy.data as { herdId: string }).herdId;
  const walked = performSpeciesChore(
    state,
    dogId,
    'walk_guardian_dogs',
    state.clock,
  );
  if (!walked.ok) throw new Error(walked.code);
  const assigned = assignGuardian(walked.state, sheepId, dogId, walked.state.clock);
  if (!assigned.ok) throw new Error(assigned.code);
  const after = predationRisk(
    SEED,
    assigned.state.livestock.find((herd) => herd.id === sheepId)!,
    assigned.state.clock,
    assigned.state,
  );
  const reduction = assignedGuardianReduction(
    assigned.state,
    assigned.state.livestock.find((herd) => herd.id === sheepId)!,
    assigned.state.clock,
  );
  return { dogHead, before, after, reduction };
}

const rows = [0, 1, 4].map((head) => riskForDogHead(head));
console.log(JSON.stringify({ seed: SEED, horizon: 'opening state, day 1', rows }, null, 2));
