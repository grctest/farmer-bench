# Stage 4 — Control decision and economics

Scope: verify `weedToolDecision` and `WEED_TOOL_ECONOMICS` (weeder 800 ¢/ac 0.4 h, hoe
1,400 ¢/ac 0.6 h, herbicide 2,800 ¢/ac 0.1 h) choose a legal, stage-appropriate tool from
state and charge the published cost through a real work order.

## Evidence matrix

| Gate | Source symbol (file:line) | What current source does | Evidence class | Result |
|---|---|---|---|---|
| Published ladder prices | `WEED_TOOL_ECONOMICS` (`application-constraints.ts:1619-1629`) | weeder 800/0.4, hoe 1,400/0.6, herbicide 2,800/0.1 | source-verified | pass |
| Stage decision table | `weedToolDecision` (`:931-986`) | herbicide always allowed (efficacy 1); hoe on non-row crop → `HOE_NON_ROW_CROP`; stage `large` → `WEED_TOO_LARGE_FOR_MECHANICAL`; weeder+small 1.0; hoe+medium 1.0; weeder+medium 0.55; else 0.7 "off-label" | source-verified | pass (validator, not a chooser) |
| Tool resolved from persisted fleet | `weedToolForOrder` (`:1013-1038`) | Bound machine/attachment wins, defaults `weeder`; caller string never sets tool | source-verified | pass |
| Tool choice is agent-driven | `scout_field` publishes `weedLadder` cost order (`field-work.ts:1035`) + `weedStage`; no engine recommender | Engine enforces legality, the agent picks | source-verified | pass (design) |
| Booking gates | `registry-work-order-activation.ts:907-990` | Hoe non-row, row-spacing, closed canopy, clean-field floor, large-weed all refuse before dispatch | source-verified | pass |
| Completion effect | `applyFieldOperationCompletion` (`crop-operations.ts:1715-1870`) | Allowed: `mechanicalSeedbankAfter(efficacy)`; rejected: seedbank +5% + 0.02 and `sprayDamage` +0.08/0.15 | source-verified | pass |
| Published cost charged | `weedCompletionCharges` (`agronomy.ts:804-865`) → `weedPassChargeCents` (`application-constraints.ts:1715`) for `operation='weed'`; `pestTreatmentChargeCents` for `spray` | Per-acre price × order acres, rounded | source-verified | partial (herbicide rung drift, WR-11) |
| Ledger posting | `settleAgronomyCharges` (`agronomy-charges.ts:26-103`): debit `crop_protection`, credit `cash`; `finance.cashCents -= totalChargeCents` (`agronomy.ts:2429`) | One balanced entry; order-id tags dedupe (`ledgerRecordsWeedOrder`, `agronomy.ts:772`) | source-verified | pass |
| Cash gate | spray path only: `registry-work-orders.ts:2382` `INSUFFICIENT_FUNDS`; `operation='weed'` has none | Mechanical pass can post against negative cash | source-verified | partial (WR-07) |
| Labour hours are used | `labourHoursPerAcre` only read at `field-work.ts:1039` (disclosure) | Scheduling uses `machinePhysicsForOrder` capacity | source-verified | partial (WR-09) |
| Catalog override seam | `weedToolEconomics(tool, catalogRow)`; `WeedLadderRowSchema` | Row validated if supplied; `CatalogBundle` has no `weedLadder` | source-verified | partial (WR-05) |

## End-to-end trace (control decision)

| Link | Exact source | Evidence class |
|---|---|---|
| Public tool | `start_work_order` (operation `weed`, optional `tool`/`implement_id`), `activate_work_order`, `scout_field`, `spray_field` | source-verified |
| Schema | `schemaWithExtraArgs('start_work_order', 'scheduler', ...)` admits `operation`, `tool`, `implement_id`, `field_id`, `acres`, `rowSpacingM`; keys are untyped `{not:null}` | source-verified |
| Registration / availability | `TOOL_REGISTRY` (`registry.ts:882`); phase `M/A/E`; `availableToolsForState` (`:1092`) | source-verified |
| Handler (create) | `start_work_order.invoke` (`scheduler.ts:394`) → `createOperationWorkOrder` → `resolveOperationSeams` (`registry-work-orders.ts:737`) | source-verified |
| Handler (activate) | `activate_work_order.invoke` → `activateOperationWorkOrder` (`registry-work-order-activation.ts:143`) | source-verified |
| Scheduler / Night | scheduler dispatch completes order → `applyFieldOperationCompletion` (`crop-operations.ts:1715`); agronomy tick charges (`agronomy.ts:2419`) | source-verified |
| Mutation | seedbank `mechanicalSeedbankAfter`; `weedResistance` stamp; `sprayDamage` on injury | source-verified |
| Persisted state | `field.weedSeedbank`, `field.weedResistance`, `field.sprayDamage`, `ledger.postings[*].orderIds` tag | source-verified |
| Invariants | `assertFieldChemicalState` (`state/invariants.ts:750`); ledger cash equality hub | source-verified |
| Observation / alert | `WEED_RESISTANCE_STAMPED`, `WEED_PASS_INJURY`, `WEED_TOO_LARGE_FOR_MECHANICAL` notices (`crop-operations.ts:1759-1842`) | source-verified |
| Ledger/NAV | `crop_protection` debit / `cash` credit once per completed order; cash reduced by total | source-verified |

## Stage verdict

**Partially pass (source-verified).** `weedToolDecision` enforces stage/geometry legality,
`WEED_TOOL_ECONOMICS` prices the two mechanical rungs exactly as published, and the cost is
posted through a real work order. Gaps: `weedToolDecision` is a validator, not a chooser (the
agent must infer from `weedStage`); the herbicide rung's 2,800 ¢/ac is never the settled
amount (settlement charges the weed guild profile, 1,800 ¢/ac for waterhemp); the published
0.4/0.6/0.1 h/ac never reach capacity; there is no cash gate for a mechanical weed pass; the
catalog row is never loaded; and the weed work-order operation is not advertised in the tool
description or schema (WR-05/07/08/09/11).
