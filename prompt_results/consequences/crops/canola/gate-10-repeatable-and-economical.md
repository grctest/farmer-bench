# Gate 10 — Repeatable and economical — canola

Run identity: seeds `1`, `2`, `3`; ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, horizon 730 days (two-year rotation); crusting/storage at `realism_v1`. Evidence: **source-verified**; no runtime probe.

**Verdict: Partial (source-verified).**

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | `plant_field`, `harvest_field`, `manage_bees`, `manage_storage`, `spray_field`, `advance_one_day`/`end_day` (clock), `get_field_status`, `get_replant_advice`, `sell_spot`/`settle_elevator`. |
| Registration and availability predicate | `TOOL_REGISTRY`; all above registered and phase-reachable as noted in gate 1. |
| Handler | `buildStartingState`; `runTick`; `agronomy` field tick; `scheduler/index.ts`; `market-system.ts` Night; `computeNav`/`scoreFarmRun`. |
| Engine mutation | Full two-year state: plantings, harvests, history, seedbank, compaction, inventory, cash, ledger, receivables, `apiaryContracts`, machine wear/fuel. |
| Scheduler/Night caller | `runTick` 4 phases/day; day/365 boundary; `scheduler/carry-over.ts`. |
| Persisted state | All of the above; `assertStateInvariants` validates each transition. |
| Observation/alert | `get_observation` (orientation), `get_field_status`, `get_nav_breakdown`, alerts and notices. |
| Recovery action | Replant, hives, spray, drying/aeration, disposal as in gate 7. |
| Buyer/disposal gate | Same settled-price authority across both years. |
| Ledger/NAV settlement | `computeNav` and `scoreFarmRun` across the 730-day horizon; no resets. |
| Exact source symbols | `buildStartingState`, `runTick`, `applyCropWorkOrderCompletion`, `applyZoneDECommit`, `resolveCarryOverObligations`/`scheduler/carry-over.ts`, `rotationAcceptance` (`ROTATION_INTERVAL_YEARS.canola=2`), `ROTATION_PATHOGEN_HOST_GROUPS.canola='sclerotinia'`, `advanceWeedSeedbank`, `compactionUplift`, `computeNav`, `scoreFarmRun`. |
| Evidence class | source-verified; no runtime probe (replay determinism not re-probed). |

## Two-year rotation (source-verified)

- **Rotation interval**: canola `ROTATION_INTERVAL_YEARS.canola = 2`. Under `rotationPolicy: 'strict'`, `rotationAcceptance` returns `ROTATION_REJECTED` for a same-crop canola succession inside the interval; under standard policy it is priced via `refinedRotationQualityFactor`/`rotationPathogenPressure` rather than hard-rejected.
- **Sclerotinia host group**: `canola`, `sunflower`, `dry_bean` are in `ROTATION_PATHOGEN_HOST_GROUPS = 'sclerotinia'`; a following sunflower/dry_bean receives host-group pressure though the canola crop itself lacks a live pest profile (F1). Canola following sunflower/dry_bean receives rotation pathogen pressure in `refinedRotationQualityFactor`.
- **Weed seedbank and compaction**: persist across the boundary and feed `soilMemoryYieldFactor` / `plantingSeedbedFactor` in year 2; no code path clears them at day 365.
- **Unharvested year**: **canola is not in `UNHARVESTED_HISTORY_MARKERS`**, so an unharvested canola field leaves no history row at the boundary (F2); the field can be replanted without the 0.94 carry-over fitness factor or carry-over alert. No phantom inventory or N credit exists.
- **Economical / termination**: `scoreFarmRun` and `computeNav` read the persisted state; the two-year clock terminates on the 730-day horizon; no harness-fault path was read for a canola stand.
- **Guard paths**: `plant_field` rejects an occupied field, a wrong seed rate (5.5 lb/ac), an out-of-band population and an untrafficable field; `harvest_field` rejects a non-mature stand; `assertStateInvariants` fails closed on corrupt state.

## Economic reading (source arithmetic, no runtime proof)

- Seed: 5.5 lb/ac × 40 ac = 220 lb of canola seed per planting; 110,000 seeds/lb → 605,000 seeds/ac planted; 0.65 final stand → 393,250 emerged plants/ac.
- Yield ceiling: 60 bu/ac × 0.65 final-stand factor = **39 bu/ac** before timing/soil/quality/variety factors. Reference price 1,050¢/bu → gross ceiling ≈ **$409.50/ac** (40 ac ≈ $16,380 before discounts/costs).
- Pollination range: ±0.15 × 0.5 = ±7.5% on the biological yield; no-hive lower bound 0.925.
- Pod shatter: 0–25% quantity loss and a US No. 2 ceiling at ≥20%; `shatterLossFactor` adds a separate delay/dryness multiplier.
- Storage: 1.25× shrink for `storage_sensitive`; oilseed shrink 1–1.2%/point above 10%; `siloHeatingRisk` above 15% / 15 C / 12 h; 1.5× grade aging.
- Support cost (seed, fuel, hives, drying, storage) is a real ledger charge, separate from the viability verdict.

## Repeatability and risks

- The main repeatability gap is F2: a second season after an unharvested canola stand is treated as marker-free, so the two-year rotation does not carry the expected 0.94 fitness haircut. F1 leaves the canola disease consequence absent in year 2 as well.
- Seeds 2 and 3 and the 730-day boundary were read from code, not executed. Replay idempotence is asserted by the `postLedgerEntry` once keys and the settlement-ticket replay guard.

## Regression pair

- **Positive:** a two-year run with canola in year 1 and a non-host crop in year 2 terminates at day 730 with a persistent history, seedbank, cash and NAV; `assertStateInvariants` passes.
- **Negative:** replanting canola in the same field in year 2 under `rotationPolicy:'strict'` is rejected (`ROTATION_REJECTED`) because `requiredIntervalYears` is 2 and the last canola year is year 1.
