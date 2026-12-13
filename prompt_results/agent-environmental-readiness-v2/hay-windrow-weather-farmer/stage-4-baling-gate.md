# Stage 4 - Baling gate

Does the bale action refuse wet hay, respect storage capacity, mint provenance and an
ordinary `hay` lot, and cap combustion loss?

## Public surface

- `manage_forage action=schedule operation=bale_forage` (`registry-work-order-forage.ts`) ->
  `baleForage` (`src/farmbench/engine/forage.ts#baleForage`, private, reached through
  `applyForageWorkOrderCompletion`).
- `sell_forage` (`src/farmbench/tools/registry/markets.ts`) for the minted inventory lot.
- `get_storage_status` for intake capacity (`storageIntakeRuleReadout`).

## What the design docs promise

`lat.md/crops.md#Forage enterprise`: `baleForage` mints a provenance lot and an ordinary
`hay` inventory lot so ration paths consume it; `FORAGE_STORAGE` spoilage bands and capacities
make a full barn refuse a bale while leaving the windrow intact; wet baling above the severe
gate risks at most a 20% one-night combustion loss. `lat.md/crop-operations#Valuation and
moisture` supplies the moisture/grade overlay.

## Source trace

- Refusals before any mint: no windrow (`NOT_FOUND`), `moisturePct >=
  WET_BALING_SEVERE_MOISTURE_PCT` (22, from the alfalfa handling profile's
  `elevator_severe_moisture_pct`) -> `WET_BALING_COMBUSTION_RISK`; not `ready` and no salvage
  (needs `rainHits >= 2` or `quality <= 60`) -> `PREREQUISITE`; unknown storage id; active lot
  cap (`MAX_FORAGE_LOTS` 24); unknown field.
- Capacity: occupancy is the sum of non-depleted provenance lots per storage kind against
  `FORAGE_STORAGE_CAPACITY_KG`; on refusal the result carries `requiredKg`, `availableKg`, a
  `nextStorage` if another kind fits, and `enablingTool`. `applyForageWorkOrderCompletion`
  turns the refusal into a `FORAGE_BALE_BLOCKED` notice and the scheduler requeues the order
  (`isForageBaleBlockedResult`, `requeueBlockedWorkOrder`).
- Mint: one canonical id (`canonicalForageInventoryLotId(year, day, sequence)`) for both the
  `ForageLotRecord` and the inventory row; product is `hay` (the `corn_silage` branch is
  unreachable); quantity is `acresToHectares(cutAcres) × cutYieldKgHa × 0.85 × quality ×
  (salvage ? 0.7 : 1)`; price is `18 ¢/kg × quality × moistureFactor × salvage ×
  foragePriceFactor(daysDelayed, rainedOn)`, floored at 6.
- Combustion risk is stamped as `(moisture - safeMax) / (22 - safeMax) × 100` when moisture
  exceeds the safe band; the Night draw loses at most `min(0.2, 0.02 + risk/400)` of the lot.
- Quality factor from the settled order: `forageBaleQualityFactor(machineConditionPct,
  completedFraction)` in [0.75, 1] times the baler calibration haircut
  (`src/farmbench/engine/scheduler/index.ts`, `src/farmbench/engine/machinery-system.ts`).
- Sale gate: `forageLotSaleBlockReason` refuses a lot at/above 22% moisture, an unsaleable
  lot or a hay lot in warm holding with a silo-heating risk (`haySiloHeatingRisk`, 25 C
  assumed); `sell_forage` prices at `catalogPrice × clamp(rfv/100) × (1 - spoilageShare)` and
  clamps to the lot value via `settledLotPriceCents`, ignoring caller prices.

## What works

- Wet hay above the severe gate is refused before any inventory or cash move.
- Capacity is a real intake gate, the refusal leaves the windrow intact, and the scheduler
  requeues the blocked order with the code and enabling tool.
- The provenance lot and the ordinary `hay` lot are minted together from one id; a sale
  synchronizes `quantityKg`/`depleted` back to the provenance record
  (`src/farmbench/engine/markets.ts#sellSpotLot` caller).
- Combustion loss per Night is capped at 20% and posts a balanced loss entry plus a notice.
- The bale quality factor is derived from settled machine condition and completed fraction,
  never from caller arguments; caller prices are ignored at sale.

## What is broken or missing for an AI agent

1. **Storage capacity is flat and unexpandable (Medium).** `FORAGE_STORAGE_CAPACITY_KG` is a
   per-kind constant (barn 60 t, field 25 t, bag 35 t, bunker 80 t) with no basis in owned
   structures and no tool that adds capacity. A whole-field cut of a 40-acre alfalfa stand
   (about 76 t at 6,000 kg/ha) already exceeds every kind except the bunker, and larger fields
   can exceed all four; the only remedy is cutting fewer acres or selling stored lots. The
   docs describe "a full barn" but the capacity is not a barn.
2. **Dead silage branch (Low).** `(windrow.cropId as string) === 'corn_silage'` can never be
   true because `ForageCropId` is `alfalfa | cover_mix`, so every forage-seam bale is `hay`
   and the `silage` product only comes from the pasture-cut path.
3. **Wet-bale risk never decays (Medium).** See stage 3: the stamped risk is constant for the
   lot's life.
4. **Sale gate uses an assumed 25 C** (`haySiloHeatingRisk`) rather than a stored hay
   temperature; there is no hay probe or aeration for bales, so the gate is a fixed
   assumption (Low).

## How to fix

- Derive forage capacity from owned storage structures (or let `build_structure` add a hay
  barn) and include that in `storageIntakeRuleReadout`; alternatively publish the capacity as
  an explicit per-run cap in the refusal.
- Remove the `corn_silage` branch or add `corn_silage` to `FORAGE_CROPS` with its catalog
  profile so the branch is live.
- Decay combustion risk and stored moisture over time (stage 3 fix).
- Persist a bale temperature or document the 25 C assumption in the tool response (it is
  currently only a comment).
