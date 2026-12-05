# 58 Stage 4 — Application (`order_input` → `apply_lime`)

Gate verdict: **Partial** (source-verified). Core path live; hopper cap is a core-loop blocker for normal fields.

| Tool/schema | Registration | Handler | Mutation | Night caller | State | Observation | Ledger/NAV | File:symbol | Class | Gate |
|---|---|---|---|---|---|---|---|---|---|---|
| `order_input` `M/A/E` | `inputsToolEntries` | catalog-priced purchase into inventory lots (unit `t` for lime) | inventory += | none | lots | quote/owned | purchase posting | `tools/registry/inputs.ts#order_input` | source-verified | Pass |
| `apply_lime` aliases `tonsPerAcre/rateTonsPerAcre/rate_t_ac/tons_per_acre` (0,10], `zoneId/zones`, `spreaderId`; **no declared schema, not in `REQUIRED_TOOL_ARGS`** → fallback schema | `fieldWorkToolEntries` order 16.5, `M/A/E` | `createLimeWorkOrder` → `createOperationWorkOrder(kind:lime_soil)` → `maybeActivateCropWorkOrder(requireRunnable)` | order/work-order effects; inventory checked at booking, debited at completion | scheduler `runScheduler`→`applyCropWorkOrderCompletion(lime_soil)`→`applyLimeWorkOrder`; zoned fields via `crop-zone-commit.ts:582 applyLimeToZones` | `field.lime{status,appliedYearIndex/Day,spreaderId}`, `field.soil.ph` | `expectedPhDelta`, locked-rate warning at booking | completion: debit `fertilizer`/credit `inventory` = lot value taken; fuel/wear via order settlement | `tools/registry-work-order-lime.ts#createLimeWorkOrder`; `engine/crop-operations.ts#applyLimeWorkOrder`; `engine/crop-completion.ts:1642` | source-verified | Partial |

Gates verified: product must be `soil_amendment` priced per ton; inventory tons ≥ requested; owned spreader with `fertilize` capability **and** `lime_spreader_kit` (`LIME_SPREADER_REQUIRED` + enabling tool, no legacy path); pH ceiling 7.0 (`LIME_PH_CEILING`); surface pass credits 30% rate, incorporation full.

Finding L58-1 (High): `requestedTons*1000 > LIME_HOPPER_CAPACITY_KG(400)` refuses any order >0.4 t total — e.g. 2 t/ac × 1 ac. No split/trip guidance, no `enablingTool` in refusal data. Whole-field liming in one call is unreachable for realistic fields; splitting by `acres` works only because repeated passes converge pH toward 6.8 (see findings).
Finding L58-2 (Medium, LP-03): no completed-soil-test precondition anywhere in `createLimeWorkOrder` — caller rate trusted within (0,10] (bounded, inventory-debited, pH-capped; not a mint).
