# Stage 2 - Grade truth from lot

- Status: **works** for stamping and reading; **finding** on route-dependent booked value (F63-05).
- Fixed seed: `--seed 1` (probe draws no RNG).
- Observed ledger delta: a `florist_a` bunch with a 325c book value sells 10 bunches for 3,250c gross, 600c direct labour, **cash +2,650c, inventory -10 bunches**; a `florist_c` bunch books 254c/unit and settles cash +1,940c. Identical grade lots harvested whole-field vs zoned settle at 325c vs 650c per bunch.
- Source symbols inspected: `flower-quality.ts#flowerHarvestGrade` (56-80), `#evaluateFlowerQuality` (85-130), `#persistedFlowerSaleGrade` (235-250), `#flowerLotGrade` (225-230), `flower-contract.ts#FLOWER_GRADES` (33-39), `crop-quality.ts#harvestQualityOverlay` flower branch (920-959), `crop-completion.ts#applyFlowerHarvestCompletion` (1380, value at 1585-1611), `crop-zone-commit.ts` zoned flower harvest (1034-1124, value at 1384-1407), `labor.ts#flowerCutHoursValueFactor` (207-215) with `MAX_DAILY_WORKED_HOURS` (531).

## Probe command

Dispatcher probe (shared setup builds the opening state, a flower cooler and one synthetic bunch lot, then creates a real `ToolSession`):

```sh
cd /workspace/farmer-bench && bun -e "$(cat <<'PROBE'
import { loadCatalogBundle } from './src/farmbench/catalog/loader.ts';
import { buildStartingState } from './src/farmbench/engine/scenario.ts';
import { buildFlowerCoolerStructure } from './src/farmbench/engine/infrastructure-assets.ts';
import { createSession, invokeTool } from './src/farmbench/runner/dispatcher.ts';
const catalog = await loadCatalogBundle();
let base = buildStartingState(catalog);
base = buildFlowerCoolerStructure(base, { clock: base.clock });
const mkLot = (id, grade, valuePerBunch) => ({ id, productId: 'cut_flowers', quantity: 100, unit: 'bunch', grade,
  valueCents: Math.round(100 * valuePerBunch), storageStructureId: 'flower_cooler',
  storageQuality: { cropId: 'cut_flowers', storedYearIndex: base.clock.yearIndex, storedDay: base.clock.day, handlingClass: 'ornamental',
    flowerQuality: { grade, turgorPct: 90, stemLengthCm: 55, bloomCount: 5, damagePct: 5, initialVaseLifeDays: 7, remainingVaseLifeDays: 7 } } });
const runProbe = async (label, lot, args, standing) => {
  let state = { ...base, inventory: [...base.inventory, lot] };
  if (standing !== undefined) state = { ...state, extendedSystems: { ...state.extendedSystems, marketSalePaths: { contracts: 0, counterpartyStanding: { florist_direct: standing } } } };
  const session = createSession({ state, catalog });
  const cash0 = session.run.state.finance.cashCents;
  const env = await invokeTool(session, args.tool, args.args);
  console.log(JSON.stringify({ label, code: env.code, price: env.data?.priceCentsPerUnit, revenue: env.data?.revenueCents,
    cashDelta: session.run.state.finance.cashCents - cash0, lotLeft: session.run.state.inventory.find((l) => l.id === lot.id)?.quantity ?? 0 }));
};
await runProbe('A whole-field-style book325', mkLot('FL-D1','florist_a',325), { tool:'sell_direct', args:{ channel:'florist_direct', crop:'cut_flowers', quantity:10, lotId:'FL-D1' } }, 50);
await runProbe('C zoned-style book650',      mkLot('FL-D2','florist_a',650), { tool:'sell_direct', args:{ channel:'florist_direct', crop:'cut_flowers', quantity:10, lotId:'FL-D2' } }, 50);
PROBE
)"
```

Observed: `A ... price 325, revenue 3250, cashDelta 2650, lotLeft 90` and `C ... price 650, revenue 6500, cashDelta 5900, lotLeft 90`.

## What works

- The grade is computed from persisted stand truth (`cumulativeQuality`, infection, hail, frost, water stress, delay) by `evaluateFlowerQuality`/`flowerHarvestGrade` (88/72/50 cutoffs), stamped on the lot as `lot.grade` and mirrored into `storageQuality.flowerQuality.grade` by both the whole-field and zoned harvest paths.
- `persistedFlowerSaleGrade` is the single reader: stamped lot grade first, then the snapshot, else `cull` - so a caller label cannot upgrade a lot and an ungraded lot cannot fall to a grain default.
- A forged caller `grade`/`premiumCents` on `sell_direct` is echoed as `ignoredArgs` and the engine uses the lot grade (probe F in stage 5).
- Night decay (`advanceStoredCropQuality` -> `advanceFlowerQuality`) runs on the Night phase in the agronomy pass and downgrades monotonically, so the sale and the decay share one clock.

## What is broken for an AI agent

- **The booked value of an identical-grade bunch depends on the harvest route.** Whole-field harvest books `base × valueFactor × flowerCutHoursValueFactor(hours)`; `flowerCutHoursValueFactor` is `clamp(24/(24+hours), 0.5, 1)` and cut flowers book 12 h/acre, so any field of 2 acres or more books at exactly **0.5×** reference. Zoned harvest books `referencePrice × (1 - dockRate) × valueFactor` with `valueFactor` defaulting to 1. Same grade, same bunch, half the settleable value on the whole-field path (probe A vs C). This is a forked valuation authority, not a deliberate grade difference.
- `flowerLotGrade` returns `${cropId}:${grade}` (e.g. `cut_flowers:florist_a`), which `isFlowerGrade`/`persistedFlowerSaleGrade` cannot parse - if it were ever wired, the lot would silently regrade to `cull`. It has zero callers today.

## Fix

- `crop-zone-commit.ts` and `crop-completion.ts`: one shared flower-lot booking helper for both paths; apply the same hours-based value factor (or drop it from both) so grade, not harvest route, sets the book.
- `flower-quality.ts#flowerLotGrade`: delete it, or return the bare ladder grade so it round-trips through `persistedFlowerSaleGrade`.
