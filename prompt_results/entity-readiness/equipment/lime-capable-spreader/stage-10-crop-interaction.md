# Stage 10 — Interaction with the crop and enterprise served

**Stage verdict:** Partially functional (`LCS-001`, `LCS-012`, `LCS-015`). All evidence `source-verified`; runtime `not re-probed`.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| Work-order completion updates persisted pH, lime freshness and inventory | `engine/crop-completion.ts:1416-1417` routes `lime_soil` to `crop-operations.ts#applyLimeWorkOrder:305-409`; `soil.ts#applyLime:672-681`; `field.lime` status/appliedYearIndex/appliedDay/spreaderId at `crop-operations.ts:390-407`; ledger `:370-389` | `source-verified` | Executed / Effective / Durable | Pass — pH + lime state survive the tick; PhD factor `soil.ts#phQualityFactor:687-694` consumed by agronomy/yield |
| pH sufficiency changes the crop decision path | `phQualityFactor` live via `engine/agronomy.ts`/`yield.ts` settlement; `nutrientSufficiency`, `soilClassYieldMultiplier` separate (`enterprise-economics.md`); `LIME_STALE_SEASONS` grading `soil-grading.ts:237-299` | `source-verified` | Effective | Pass — liming lifts pH sufficiency, not the class ceiling |
| Observation reports stale-lime and sufficiency status | `tools/registry/observe.ts:953-984` (`status`, `spreaderId`, `limeStaleStatus(...)`); `observe.ts#FieldObservation` `ph`/`limeStale`/`limeStatus` `:534,563-564`; `recommend_lime` `w3-read-tools.ts:219-260` | `source-verified` | Observable | Pass |
| Sufficient / stale / out-of-window spreading is consequential or refused | no refusal: `createLimeWorkOrder` accepts any field with inventory (`registry-work-order-lime.ts:25-98`); `applyLime` always shifts pH toward 6.8 and caps at 8.5 (`soil.ts:676-680`); stale lime is only a 0.97 yield factor (`soil-grading.ts:302-304`) and cannot mature within 365 days (`:202-204`) | `source-verified` | Effective / Observable | **Fail — `LCS-012`** and partial for sufficiency |
| `incorporationPlanned` default | `createLimeWorkOrder:114-117,168-171` omits the flag unless caller passes a boolean; `applyLimeWorkOrder:363-369` applies full rate when the flag is `undefined` and stamps `lime.status='incorporated'` (`:398-400`) | `source-verified` | Effective | **Fail — `LCS-015`** (surface spreading can claim full pH credit by omitting the flag) |
| `fertilizerNutrientApplication` moves nutrient pools | `engine/fertilizer.ts#fertilizerNutrientApplication:31-` is consumed by `applyFertilizerWorkOrder` (`crop-operations.ts:190-300`), not by lime (lime only changes pH through `applyLime`, no N/P/K credit) | `source-verified` | Effective | Pass with scope note — lime's crop effect is pH/sufficiency, not a nutrient addition |

## Full end-to-end trace

- **Public tool / action + exact schema:** `apply_lime` (`M/A/E`; `tonsPerAcre`/`rateTonsPerAcre`/`rate_t_ac`, `productId` default `lime`, `fieldId`, `zoneId`/`zones`, `spreaderId`, `incorporationPlanned`); reads `get_field_status`, `get_soil_report`, `recommend_lime`, `get_nutrient_status`.
- **Registration / availability predicate:** `apply_lime` single entry `field-work.ts:360-370`; read tools in `observe.ts`/`observability.ts`/`w3-read-tools.ts`; all provider-visible; no domain predicate blocks lime.
- **Handler:** `createLimeWorkOrder:20-188`; `maybeActivateCropWorkOrder:174-177` (`requireRunnable:true`); `activateWorkOrder` binding.
- **Engine mutation:** `applyLimeWorkOrder:305-409` (inventory, soil, `field.lime`, ledger); `applyLime:672-681`; `phQualityFactor` in agronomy settlement; `limeStaleStatus` grading `soil-grading.ts:237-299`.
- **Scheduler / Night caller:** `runScheduler` completes the order and calls `applyCropWorkOrderCompletion` (`scheduler/index.ts:1548-1551,1611-1629`) → `crop-completion.ts:1416-1417`; agronomy tick applies pH factor thereafter.
- **Persisted state + invariants:** `field.soil.ph`, `field.lime.status`/`appliedYearIndex`/`appliedDay`/`spreaderId`, `state.inventory` lime lots, ledger; invariants `state/invariants.ts:475-535` (lime rate finite, operation coupling), `state/invariants-foundation.ts:72-73,743-749`.
- **Observation / alert:** `buildObservation` lime status/staleness (`observe.ts:953-984`), `get_field_status` ph, `recommend_lime` t/ac, legacy warning on omitted spreader id (`registry-work-order-lime.ts:178-187`).
- **Ledger / NAV settlement:** lime `fertilizer` debit / `inventory` credit (`crop-operations.ts:370-389`); pH gain reaches NAV via crop yield/quality, not a separate asset line; no double count of the lime lot after consumption.
- **Exact source symbols / evidence class:** all `source-verified`; runtime `not re-probed`.
- **Callers / rollback / duplicates / economics:** `applyLimeWorkOrder` has a single live caller (`crop-completion.ts:1417`); completion rejects invalid field area/overdraft with `TypeError` (harness-class) rather than a typed tool code — noted, not a standard-path crash; no caller-controlled pH.

## Finding references

- `LCS-001` — spreader gate optional (High; historical `M-58-2`).
- `LCS-012` — stale-lime window unreachable in one horizon (Medium; historical `H-58-1`).
- `LCS-015` — incorporation default grants full pH credit (Medium).
