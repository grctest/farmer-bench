import type { GameActionView } from './types';

// @lat: [[web-client#Web client#Game logic#Action hints]]
const ACTION_HINTS: Readonly<Record<string, string>> = {
  plant:
    'Seed must be in inventory and the field needs a seedbed. Till first if the field is bare.',
  till: 'Tillage creates the seedbed. Check the tillage strategy and ground conditions before working wet soil.',
  fertilize:
    'Soil test first so you apply the right nutrient. Excess nutrients can run off.',
  spray:
    'Check the label, wind and the harvest interval before spraying. A bad window wastes the pass.',
  scout:
    'Scouting is cheap and reveals pests, weeds and disease before they cost a harvest.',
  harvest:
    'Harvest is gated by maturity, moisture and machine capacity. Have storage or a buyer ready.',
  irrigate:
    'Water needs a working source and right. Frozen or broken water infrastructure blocks the pass.',
  'buy-livestock':
    'Check housing headroom, starter feed and cash before buying. The purchase reserves three days of feed and water.',
  feed: 'Feed comes from inventory. Order more in the Shop if the herd is short.',
  water:
    'Water needs a working source. Thaw frozen waterers before the herd drinks.',
  treat:
    'Treatment creates a withdrawal window that blocks sales. Check the sale block before treating.',
  collect: 'Collect eggs or milk into inventory, then sell or process them.',
  sell: 'Pick the product and quantity. The preview shows the haircut and net settlement.',
  'hire-worker':
    'Hiring costs cash and a new worker ramps up for 14 days. The wage you post must fit the going band for the role.',
  quarantine:
    'Quarantine blocks every sale outlet until the window passes. It is for bought-in herds.',
  'manage-workforce':
    'Duties, specialties, roster gaps and certification exams live here. Check fatigue before adding duties.',
  'raise-transplants':
    'A batch has a ready date and an expiry window. Check the Nursery card before raising another tray.',
  'plant-transplants':
    'One batch is consumed once. Check the night low and the frost gate on the Nursery card first; a cold hand-off reduces the stand.',
  manage_greenhouse:
    'Protected cultivation: watch the temperature, humidity and controller mode before trusting a transplant window.',
  cut_flowers:
    'Cut at the right bloom stage and cool the stems quickly. A warm bunch loses vase life even when the field looked fine.',
  graze:
    'Grazing recovers pasture: check the residual height and rest days before moving the herd.',
  move_livestock:
    'Moving stock changes feed, water and pasture pressure. Check the destination before the herd walks.',
  apply_soil_amendment:
    'Amendments are priced per acre and persist across seasons. Compare cost, duration and the nutrient cap before applying.',
  install_drainage:
    'Drainage pays back slowly: check the outlet, spacing and soil before spending on tile.',
  mix_tmr:
    'A ration is only as good as its feed test. Check each ingredient and the mixer hours before feeding.',
  respond_to_complaint:
    'Answer a complaint with the priced mitigation, not silence: standing moves on the response.',
  get_zone_detail:
    'Zones split one field into management areas. The desk lists the published zone ids; a zone detail rolls their crops and values up.',
  'release-beneficials':
    'Release beneficial insects while a pest is present. They support biodiversity and suppress the pest without a spray.',
  'pasture-graze':
    'Grazing a paddock pays twice when residual height and rest days hold: the grass recovers (double recovery) and the herd gains. Check both before moving the herd.',
  'respond-incident':
    'A disaster incident takes a playbook action at the engine cost: answer it inside the notice window and the response is recorded.',
  'hold-flowers':
    'Cold chain: move cut stems into cooler holding quickly and set the target temperature. A warm bunch loses vase life even when the field looked fine.',
  apply_eqip_preapproval:
    'Get cost-share preapproval before starting the practice: work started without it may not be reimbursed.',
  build_digester:
    'A digester turns manure into biogas and digestate. Check the capital cost before building; the biogas revenue is collected separately.',
};

export function actionHint(action: {
  readonly id: string;
  readonly toolName: string;
}): string | undefined {
  const direct = ACTION_HINTS[action.id];
  if (direct !== undefined) return direct;
  const segments = action.toolName.split('_');
  for (let length = segments.length; length > 0; length -= 1) {
    const byTool = ACTION_HINTS[segments.slice(0, length).join('_')];
    if (byTool !== undefined) return byTool;
  }
  if (/^get_|^list_|^inspect_|^view_|^read_/.test(action.toolName)) {
    return 'This is a read-only check. It will not change the farm.';
  }
  return undefined;
}

export function hintCount(actions: readonly GameActionView[]): number {
  return actions.filter((action) => actionHint(action) !== undefined).length;
}
