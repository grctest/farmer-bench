# Stage 4 — Curing and baling

Agent goal: cure windrows through Night, survive rain/spoilage, bale into a provenance lot plus an ordinary `hay` inventory lot.

## Intended behavior (design intent)

`lat.md/crops.md#Forage enterprise`: `advanceForageNight` cures windrows on the `forage` stream, spoils stored lots on `forage.spoilage`, and `baleForage` mints a provenance lot and an ordinary `hay` lot "so existing ration paths consume it without a parallel feed economy". `lat.md/crop-operations.md#Hauling and storage` covers storage spoilage; `lat.md/weather.md#Daily weather` provides the rain driver; `lat.md/simulation.md#Phase clock` defines the night tick.

## What works now (verified on seed 1)

- **FIXED since v1 (S2):** the nightly forage pass now runs on owner-only farms. `src/farmbench/engine/labor-system.ts#runNightDomainPasses` (:535-556) calls `advanceForageNight` at :546, and the `state.labour === undefined` early-return path calls it when `isNight` (:585-595, call at :594-595); the hired-labour path calls the same helper at :926-927. This is recorded in `agent-readiness/implementation-status.md#Owner-only night passes — fixed`.
- Probe (diagnostic cap patch to create the cut): a day-3 windrow advanced across nights to `moisturePct: 84`, `qualityPct: 78`, `rainHits: 2`. A second probe with an injected forage seam showed moisture 71→90, quality 92→71, rainHits 0→3 over four nights on the owner-only opening. Curing math is real: `advanceCuring` (`src/farmbench/engine/forage.ts:232-260`) dries by temperature/humidity and adds +9 moisture / −6 quality per rainy day.
- Lab resolution now runs on the same owner-only night: a pending test (`resultDay: 4`) resolved to `rfv: 92` and the lot's `testedRfv` was set to 92 in the injected-seam probe (`src/farmbench/engine/forage.ts:301-315`).
- `baleForage` (`src/farmbench/engine/forage.ts:325-426`) is implemented: it mints a `ForageLotRecord` plus an inventory lot with `productId: 'hay'` (or `'silage'`), `valueCents`, and a `storageQuality` block, and posts storage cost to the ledger. It is reachable only through `applyForageWorkOrderCompletion` (private, no direct tool action).

## What is broken or missing now (current source)

- **S5 (still-open, High):** storage spoilage has no economic effect. `advanceForageNight`'s spoilage branch (`src/farmbench/engine/forage.ts:284-300`) rolls on `forage.spoilage` and on a hit only decrements `ForageLotRecord.qualityPct` by 1 (`Math.max(30, qualityPct - 1)` at :296-299). It never reduces `quantityKg`, the linked inventory lot's `quantity`, `valueCents`, or the lot's `valueCentsPerKg` — all fixed at bale time (`src/farmbench/engine/forage.ts:354-405`). The injected-seam probe confirmed quantity 100,000 kg / value 1,600,000¢ unchanged after four nights. `FORAGE_STORAGE.field` advertises 4%/month (`src/farmbench/engine/forage.ts:50`) but loses nothing.
- **S8 (still-open):** cure target 18% is not achievable in rainy early season. With no forecast gate on cutting (stage 3), a badly timed cut degrades quality toward the floor of 35 while moisture is pushed back up (`src/farmbench/engine/forage.ts:241-258`), yielding unbaleable hay with no salvage path: `baleForage` requires `windrow.status === 'ready'` (moisture ≤ target) at :338-339.
- Baling also inherits S1 (no capable equipment) and S4 (failed settlement), so it is unreachable through the public tool surface without diagnostic patches.

## Exact fixes

- Make spoilage reduce `quantityKg` by `FORAGE_STORAGE[storageId].monthlyLossPct / 30` (scaled by the moisture multiplier already computed at `src/farmbench/engine/forage.ts:294`) and pro-rate the linked inventory lot's `quantity`/`valueCents` via `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity`, keeping the quality haircut as an additional RFV effect (`src/farmbench/engine/forage.ts:284-300`).
- Calibrate `advanceCuring` (`src/farmbench/engine/forage.ts:232-260`) so a dry 5-day window reliably reaches target moisture; add a cut-weather gate (stage 3) and a steep-discount salvage bale so a rain-ruined windrow is not a permanent dead end.
- Expose a direct `manage_forage bale` action or fix the work-order path (stage 3) so baling is reachable on the public surface.

## Citations

- `lat.md/crops.md#Forage enterprise` → `src/farmbench/engine/forage.ts#advanceForageNight`, `#baleForage`
- `lat.md/crop-operations.md#Hauling and storage` → `src/farmbench/engine/storage-logistics.ts`
- `lat.md/simulation.md#Phase clock` → `src/farmbench/engine/labor-system.ts#runNightDomainPasses`, `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`
