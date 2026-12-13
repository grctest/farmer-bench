# Stage 2 - Triggering

Goal: `manage_livestock action=feed` with `inventoryLotId`, integer `quantityKg` and optional `components`, `rationId`, `transitionDays`, `moldRisk` produces specific outcomes for dangerous ingredients, abrupt switches, species-cross-use and copper mismatch rather than silent acceptance.

## Trace

- Public tool/action: `manage_livestock` (`src/farmbench/tools/livestock/livestock.ts:92`, order 81, phase `M/A/E`, prerequisite domain `livestock`), handler `src/farmbench/tools/livestock/registry-livestock.ts#feedLivestock` (line 513).
- Registration: one entry; no shadow registration. No hand-written `inputSchema`, so the provider schema is the generated `fallbackArgKeysFor('manage_livestock')` projection (`src/farmbench/tools/registry.ts#fallbackInputSchema`).
- Handler gates in order (source-verified): herd lookup, lot lookup, `isLotQuarantined` -> `FEED_HOLD` (line 564), integer `quantityKg` in `(0, lot.quantity]` -> `VALIDATION_ERROR` (line 576), component resolution, ration completeness (`RATION_INCOMPLETE` unless opted in), abrupt-switch detection (`transitionDays < 7`), `moldRisk = max(feedSafetyAssay(lot), caller)`, `assessFeedHazard` (line 720), `FEED_HAZARD_REFUSED` for assay-contaminated or `COPPER_TOXICITY` unless `allowHazard` (lines 723-742), copper dose application, then the state write.
- Engine mutation: herd `feedReserveKg`/`feedReserveValueCents`, `healthPct`, `feedQuality`, `feedLot`, optional `fedTMRUntil*`; inventory lot quantity/value debited; copper vet cost posted to `veterinary`/`cash`.
- Scheduler/Night caller: none for the feed action; the Night herd tick consumes the persisted `feedLot`/`feedQuality` (stage 3).
- Persisted state and invariants: `HerdState.feedLot`, `feedQuality`, `feedReserve*`, `healthPct`; `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock` bounds reserves/health.

### Hazard outcome matrix (source-verified)

| Input condition | Function | Outcome |
| --- | --- | --- |
| Lot assay `contaminated` (moisture >= 18 or quality <= 0.4) | `livestock-depth.ts#feedSafetyAssay` -> `assessFeedHazard` | `MYCOTOXIN_RISK`, health -8, value x0.4, dairy `productUnits` zeroed; refused with `FEED_HAZARD_REFUSED` unless `allowHazard` |
| Lot assay `suspect` (moisture >= 14 or quality <= 0.7) | same | `MYCOTOXIN_RISK`, health -2, value x0.7; **not refused** |
| Caller `moldRisk: 'moldy'` on a clean lot | `max(assay, caller)` | `MYCOTOXIN_RISK` health -8; not refused (F2 penalty path) |
| Sheep fed `mineral-mix` | `feedHazardFromCatalog` -> `assessFeedHazard` | `COPPER_TOXICITY`, refused unless `allowHazard`; with `allowHazard`, `assessCopperPoisoning`/`applyCopperPoisoning` removes head, posts vet cost |
| Abrupt ration change (`transitionDays < 7`) | `assessFeedHazard` | `ACIDOSIS_RISK`, health -4, value x0.85; accepted, stamps `lastRationChange*` |
| Off-card species product | `assessFeedHazard` | `SPECIES_CROSS_USE`, health -1, value x0.8; accepted |
| Lot under feed-safety hold | `isLotQuarantined` | `FEED_HOLD` with `enablingTool: manage_livestock`, `action: manage_feed_safety`; state unchanged |

## Evidence matrix

| Gate | Verdict | Evidence class | Exact symbol | Note |
| --- | --- | --- | --- | --- |
| Exposed | Partial | source-verified | `toolArgSchema`/`fallbackArgKeysFor`, `src/farmbench/tools/input-schema-fallbacks.json` | The exported schema admits `inventoryLotId`, `quantityKg`, `herd_id`, `feedSafetyAction` etc., but **not** `components`, `rationId`, `transitionDays`, `moldRisk`, `bunkCmPerHead`, `allowHazard`, `phase`, `allowIncompleteRation`, `rationPolicy` - all advertised in the description at `livestock.ts:97` and read by the handler. Finding FH-1. |
| Reachable | Pass | source-verified | `availableToolsForState`, opening herd `H-001` | Requires a herd; the canonical opening has one layer herd; a feed lot must be in inventory (buy via `order_input` or harvest). |
| Executed | Pass | source-verified | `feedLivestock` | Real handler, synchronous mutations, non-destructive rejection (returns the original `state` on every refusal branch checked). |
| Effective | Partial | source-verified | `assessFeedHazard`, `feedHazardFromCatalog` | Moldy and copper outcomes change health/value/head; suspect and cross-use only discount. The `feedHazard` ingredient table (`livestock-depth.ts:205`) can never match a catalog product id, so its nitrate/cottonseed/urea limits are dead (finding FH-2 covers the notice; the same root cause makes the threshold branch unreachable). |
| Observable | Partial | source-verified | result `data` fields `feedHazardCode`, `hazard`, `hazardNote`, `moldRisk`, `feedSafetyAssay`, `ignoredArgs` | Refusals carry `hazard`, `assay`, enabling tool; success exposes the hazard code. |
| Settled | Pass | source-verified | `postLedgerEntry` copper ledger | Vet cost settles; feed lot value moves inventory -> herd reserve at `hazard.valueFactor`.
| Repeatable | Pass | source-verified | - | Same inputs, same branch; no RNG in this handler. |

## Stage verdict

Triggering is **partially functional**: the refusal path (F1) and assay-derived mold risk (F2) work, but a native schema-driven provider cannot express the ration, transition, mold or override controls the tool advertises (FH-1), and the ingredient-based hazard probe is unreachable with catalog product ids (FH-2 root cause).
