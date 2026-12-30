# Stage 4 — Control decision and economics

**Question.** Do `weedToolDecision` and `WEED_TOOL_ECONOMICS` (weeder 800 ¢/ac 0.4 h, hoe 1,400 ¢/ac 0.6 h, herbicide 2,800 ¢/ac 0.1 h) choose a legal, stage-appropriate tool from state and charge the published cost through a real work order?

**Gate verdict: Partial** (source-verified). The economics and work-order charge path are live and correct, and the stage/crop gates are specific; however the engine validates the agent's chosen tool rather than selecting one, the chemical pass's residue writer is skipped on zoned fields (HC-01) and is product-blind (HC-02), and there is no cash preflight (HC-05).

## Evidence matrix

| Gate | Evidence | Source | Evidence class |
| --- | --- | --- | --- |
| Published economics | `WEED_TOOL_ECONOMICS = { weeder: 800 ¢/ac, 0.4 h; hoe: 1,400 ¢/ac, 0.6 h; herbicide: 2,800 ¢/ac, 0.1 h }` | `src/farmbench/engine/application-constraints.ts:1619–1630` | source-verified |
| Stage/crop decision | `weedToolDecision`: herbicide always allowed; hoe on non-row crop → `HOE_NON_ROW_CROP` (0 efficacy); large weeds with any mechanical tool → `WEED_TOO_LARGE_FOR_MECHANICAL`; weeder small → 1.0; hoe medium → 1.0; weeder medium → 0.55; otherwise 0.7 | `src/farmbench/engine/application-constraints.ts:931–948` | source-verified |
| Row-crop set | `ROW_CROP_IDS` + `isRowCrop` (corn, sorghum, soybean, sunflower, potato, sugar_beet, dry_bean, …) | `src/farmbench/engine/application-constraints.ts:877–886, 913–915` | source-verified |
| Live enforcement at activation | `activate_work_order` re-checks hoe/non-row (`HOE_NON_ROW_CROP`), row spacing (`ROW_SPACING_MISMATCH`), canopy (`CANOPY_CLOSED`), clean-field threshold (`WEED_PRESSURE_BELOW_THRESHOLD`, enabling `scout_field`) and large weeds (`WEED_TOO_LARGE_FOR_MECHANICAL`) before binding | `src/farmbench/tools/registry-work-order-activation.ts:904–1000` | source-verified |
| Live enforcement at completion | `applyCropWorkOrderCompletion` for `operation === 'weed'` runs `weedToolDecision`, applies `mechanicalSeedbankAfter(efficacy × timing × resistance)`, and on rejection books seed spread (`mechanicalSeedbankAfter(..., 0, true)`) plus spray damage (`0.15` hoe on non-row, else `0.08`) | `src/farmbench/engine/crop-operations.ts:1720–1870` | source-verified |
| Work-order charge | Completed `weed` orders not already in the ledger are priced as `weedPassChargeCents(tool, order.acres)` (or the weed-guild profile's `pestTreatmentChargeCents` only when the order is chemically tagged) and posted once per order | `src/farmbench/engine/agronomy.ts:804–866` (`weedCompletionCharges`); `src/farmbench/engine/application-constraints.ts:1703–1740` | source-verified |
| Ledger posting | `settleAgronomyCharges` posts one balanced entry: debit `crop_protection`, credit `cash`; `finance.cashCents` is reduced by the total; tagged with the order id so a replay is not charged twice | `src/farmbench/engine/agronomy-charges.ts:26–118`; `src/farmbench/engine/agronomy.ts:2419–2449` | source-verified |
| Tool choice surface | `scout_field` publishes `weedLadder` cost-ordered (weeder, hoe, herbicide) with `weedLadderSource` and a note that scouting charges no cost; the agent selects the tool via `start_work_order` `operation: 'weed'` + `tool` | `src/farmbench/tools/registry/field-work.ts:1035–1047`; `src/farmbench/tools/registry/scheduler.ts:347–386` | source-verified |
| Implement resolution | `resolveOperationSeams` resolves an owned `weeder`/`hoe` (or `equipmentId` containing `hoe`/`weeder`), otherwise `VALIDATION_ERROR`; `weedToolForOrder` resolves from persisted bindings, defaulting to weeder | `src/farmbench/tools/registry-work-orders.ts:747–827`; `src/farmbench/engine/application-constraints.ts:1013–1036` | source-verified |
| Opening reachability | Starting fleet has tractors/planter/combine/truck but no weeder, hoe or sprayer; the implements are purchasable (`mechanical_weeder` 900,000 ¢, `row_hoe` 400,000 ¢, `sprayer_pull_60ft` 2,200,000 ¢) against opening cash 10,000,000 ¢ | `src/farmbench/catalog/data/equipment.json:1001–1045, 663–700`; `src/farmbench/engine/scenario.ts:80` | source-verified |
| Chemical path | `spray_field` requires `product_id` and `rate_l_ac`, enforces label gates, and its completion writes `herbicideCarryover` for every labelled product only when the whole-field path runs (zoned sprays skip it, HC-01; product-blind, HC-02) | `src/farmbench/tools/registry/field-work.ts:348–447`; `src/farmbench/engine/crop-operations.ts:1212–1217`; `src/farmbench/engine/scheduler/index.ts:2664–2701` | source-verified |

## Trace

| Layer | Trace | Symbol / file | Evidence class |
| --- | --- | --- | --- |
| Public tool / action | `start_work_order { operation: 'weed', fieldId, tool? }`; `activate_work_order`; `scout_field`; `spray_field` | `src/farmbench/tools/registry/scheduler.ts:347`; `src/farmbench/tools/registry/field-work.ts:348, 708` | source-verified |
| Registration / availability | `scheduler` (phase M/A/E) and `field_work` (phase `*`) domains, no state predicates; `start_work_order` schema admits `operation` and `tool` (verified in generated arg table) | `src/farmbench/tools/registry.ts:1006`, `:1092`; `src/farmbench/tools/input-schema-fallbacks.json` (`start_work_order` keys) | source-verified |
| Handler | `createOperationWorkOrder` → `resolveOperationSeams` → `createWorkOrder`; completion in `crop-operations` weed branch | `src/farmbench/tools/registry-work-orders.ts:837–1400`; `src/farmbench/engine/crop-operations.ts:1720–1870` | source-verified |
| Engine mutation | `weedSeedbank` reduced by `mechanicalSeedbankAfter`; rejected pass raises seedbank and spray damage; chemical spray adds carryover and reduces seedbank | `src/farmbench/engine/crop-operations.ts:1847–1870`, `:1212–1258` | source-verified |
| Scheduler / Night caller | Scheduler activates/completes the order; agronomy on the same tick settles `weedCompletionCharges` | `src/farmbench/engine/agronomy.ts:804, 2419–2449`; `src/farmbench/engine/tick.ts:83–125` | source-verified |
| Persisted state / invariants | Order status/acres and field `weedSeedbank`/`sprayDamage`; invariant bounds 0..1 | `src/farmbench/engine/state/invariants.ts:750–756` | source-verified |
| Observation / alert | `scout_field` `weedLadder` and resistance; `weedManagementAlerts` seedbank/resistance alerts; `get_field_status` `weedRisk` | `src/farmbench/tools/registry/field-work.ts:1035`; `src/farmbench/engine/observe-alerts.ts:2855–2932`; `src/farmbench/tools/registry/observability.ts:441–503` | source-verified |
| Ledger / NAV settlement | Balanced `crop_protection` debit / `cash` credit via `settleAgronomyCharges`; once-keyed by order tag | `src/farmbench/engine/agronomy-charges.ts:26–118`; `src/farmbench/engine/agronomy.ts:2420–2436` | source-verified |

## Notes

- "Choose" is agent choice validated by `weedToolDecision`; the engine does not auto-pick a tool on its own. This is consistent with the tool surface (`tool` argument) and the cost-ordered `scout_field` ladder.
- The published ladder cost excludes the chemical product price (herbicide-broadleaf 1,850 ¢/L at max 2.5 L/ac ≈ 4,625 ¢/ac consumed at completion), so the true chemical pass cost is above the 2,800 ¢/ac tool line. That is a catalogue pricing fact, not a defect in `WEED_TOOL_ECONOMICS`.
- Mechanical control requires a capital implement purchase; this is reachable and affordable from opening cash but is real friction.

