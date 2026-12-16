# Stage 4 - Dedupe

- Status: **works**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `src/farmbench/engine/insurance-engine.ts#preventedPlantingClaimKey` (569), `#preventedPlantingDedupeKey` (533), `#preventedPlantingPaidKey` (555), `#preventedPlantingAcresKey` (581), `#preventedPlantingCumulativeKey` (592), `#preventedPlantingPolicyAcresKey` (609), `#preventedPlantingAcresBlock` (623), `#settleDuePreventedPlanting` (649).

## What works

- One claim per policy/event/year is enforced by `pp_claim:<policy>:<event>:<year>`, plus a paid key per claim identity, an acre marker written at filing, a crop-year cumulative pool and a per-policy acre key.
- Settlement re-reads the persisted acre marker and calls `preventedPlantingAcresBlock` again, so a crop planted or harvested after filing drops the item instead of paying.
- Duplicate scheduled items are removed with a `PREVENTED_PLANTING_DUPLICATE` notice rather than a second indemnity.

## What is broken

No defect: a multi-day event cannot pay repeatedly.

## Fix

None.
