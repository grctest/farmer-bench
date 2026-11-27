# Stage 2: Triggering — feed-hazard auditor farmer

Evidence: **source-verified** from current `src/` reads on 2026-11-27; prior audits are **historical/committed-artifact** leads only. No operator-authorized fixed-seed dispatcher probe, `bun test`, check chain, or live provider was run — runtime behavior is **not re-probed**. Design context: 365-day horizon, four phases; no run seed/ruleset/opening scenario is claimed as evidence.

## Verdict
Technical support: **Not functional** for refusal. Hazards are assessed and priced but never block a feed.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Dangerous ingredients detected | `assessFeedHazard` `engine/livestock-ration.ts:313-360` returns MYCOTOXIN_RISK (penalty 8/2), COPPER_TOXICITY (12), ACIDOSIS_RISK (4), SPECIES_CROSS_USE (1) | source-verified | pass |
| Abrupt switch + copper mismatch outcomes | handler :505-532 computes `abrupt = rationChanged && transitionDays<7`; `assessFeedHazard` productId/moldRisk | source-verified | pass |
| Feed still completes on hazard | handler `registry-livestock.ts:662-690` debits lots, credits `feedReserve`, applies `healthPct - hazard.healthPenalty`, dumps dairy product; no reject branch after `:524` | source-verified | **fail for refusal** |
| Only pre-existing quarantine rejects | `:428-438` (`lot is under feed-safety quarantine`, enablingTool `manage_livestock action=manage_feed_safety`) | source-verified | pass, but requires earlier hold |
| `moldRisk` caller-controlled | `:527-531` reads `input['moldRisk']`, accepts only 'moldy'/'suspect', defaults 'none' | source-verified | **fail** |
| Integer kg / lot integrity | `Number.isSafeInteger(quantityKg) && quantityKg>0 && <=lot.quantity` `:440-449`; component lots backed `:607-623` | source-verified | pass |

## Complete trace
- **Tool/schema**: `manage_livestock action=feed` with `inventoryLotId` (mirrored from `lot_id` by `normalizeToolArgKeys`, `registry-types.ts:343-352`), integer `quantityKg`, `components`, `rationId`, `transitionDays`, `moldRisk`.
- **Handler**: lot lookup → quarantine gate → quantity validation → `assessFeedHazard` → debit lots → write `feedLot`/`feedQuality`/health.
- **Engine mutation**: `hazard.valueFactor` scales credited value (`:662-665`); `healthPct` reduced (`:678`); dairy `productUnits` zeroed (`:679-687`).
- **Night caller**: `advanceHerdForTick` `livestock-tick.ts:663+` (see stage 3).
- **Invariants/NAV**: `postLedgerEntry` inventory/lots; `scoreFarmRun` engine/scoring.ts.
- **Findings**: F1 (High), F2 (High).
