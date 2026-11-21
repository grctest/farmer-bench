# Stage 6 — Settlement

## Intended behavior

`lat.md/crops#Crops and soil#Yield and harvest` states that harvest settlement derives biological yield from `yieldPotentialPerAcre × cumulativeQuality`, applies grade/moisture, and creates lots via `harvestToInventory`. `lat.md/crop-operations#Crop operations#Harvest losses and field history` adds combine/header/rock losses on top; `lat.md/tool-domains#Tool domains#Registry groups` describes work-order activation and scheduling. Prompt §3 expects graded lots into inventory reflecting loss-adjusted yield.

## What works now

- Settlement is a real mutation, not a notice. `applyHarvestCompletion` (`src/farmbench/engine/crop-completion.ts:713-1157`) requires `stage === 'mature'` (`:713-717`), computes biological yield and moisture loss (`:722-754`), builds a graded lot with `harvestToInventory` (`:962-1018`), clears the field stand and settles nutrients (`:1035-1077`), posts a stony-ground repair bill when applicable (`:1081-1110`), and appends to `harvestLog` (`:1127-1137`).
- `harvestToInventory` (`src/farmbench/engine/harvest.ts:333-378`) mints a canonical lot with `productId`, `quantity`, `unit`, `moisturePct`, `testWeight`, `grade`, `valueCents`, and the `harvestReport`. `harvestGrade` (`:80-98`) assigns the grade from moisture/test weight; `moistureDiscountCents` (`:101-126`) prices wet grain.
- The `harvestReport` carries the loss evidence the agent needs to learn: `rotorLossPct`, `crackedGrainPct`, `rockIngestionDowntimeDays`, `yieldPotentialPerAcre`, `biologicalYieldPerAcre`, `harvestedYieldPerAcre`, `cumulativeDailyQuality` (`crop-completion.ts:990-1017`; interface at `harvest.ts:18-39`).
- The loss-adjusted quantity does reach the lot: probe tuned lot `harvestedYieldPerAcre: 20.46` (814 bu) vs. bad `18.84` (750 bu), with `rotorLossPct`/`crackedGrainPct` in the report and `grade: 'sample'` for bad settings. Operator skill is in `settledValueFactor` (`:952-960`).
- Graded lots are held for the sale path: `sell_spot` prices an explicitly graded lot by id (`lat.md/events-markets#Markets and risks#Markets and prices`), but it is phase-gated to Evening (probe: `PHASE_NOT_ALLOWED` in morning) and requires a current spot quote plus drying/haul for a wet lot (probe: wet `high moisture` lot returned `INVALID_SALE` — marketing is out of scope for this persona).

## What is broken or missing now

- The wrong-header and rock losses from stage 4 never reach settlement: mismatch results in no lot at all, and rock downtime is written only into `harvestReport.rockIngestionDowntimeDays` rather than changing machine state or the order. Settlement therefore reflects tuning and moisture but not two of the persona's four levers. (N-01, N-02)
- The dormant `machinery-system.ts#applyCombineLoss` (`:607-688`) is a second settlement-time haircut on the same lot id `L-{order.id}`; it did not fire in seed-1 probes but remains a duplication hazard (stage 3). (N-06)
- `testWeight` is `null` on probe lots and `harvestGrade` falls back to a synthetic `54 + 6 × cumulativeQuality` (`crop-completion.ts:983-986`); `lat.md/crop-operations` notes calibrated per-crop test-weight curves are open. This weakens grade fidelity but is a known provisional. (Info)

## Exact fixes

1. Implement the header loss and rock damage/downtime at settlement as described in stage 4 so every priced lever changes the lot.
2. Remove or consolidate the duplicate `applyCombineLoss` path (stage 3).
3. Surface the `harvestReport` loss fields in a status tool (e.g. `get_field_status` last-harvest line or a `get_harvest_log` read) so the agent can attribute the value swing to its tuning without parsing raw inventory objects.
