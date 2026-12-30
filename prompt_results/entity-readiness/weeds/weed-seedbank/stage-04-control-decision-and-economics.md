# Stage 4 — Control decision and economics

**Question.** Do `weedToolDecision` and `WEED_TOOL_ECONOMICS` (weeder 800¢/ac 0.4 h, hoe 1,400¢/ac 0.6 h, herbicide 2,800¢/ac 0.1 h) choose a legal, stage-appropriate tool from state and charge the published cost through a real work order?

**Gate verdict: Partial** (source-verified). The decision table, stage legality, per-acre cost and real work order are all present for the mechanical path, and mechanical weeding reduces the persisted field seedbank. The chemical path has a High defect on zoned fields (WD-01) and the ladder has two Low gaps (WD-07, WD-08).

## Evidence matrix

| Gate | Evidence | Source | Evidence class |
| --- | --- | --- | --- |
| Economics constants match the brief | `WEED_TOOL_ECONOMICS`: weeder 800¢/ac 0.4 h, hoe 1,400¢/ac 0.6 h (`mechanical_weeder`, `row_hoe`), herbicide 2,800¢/ac 0.1 h. | `src/farmbench/engine/application-constraints.ts:1619` | source-verified |
| Legal, stage-appropriate tool chosen from state | `weedToolDecision(seedbank, { tool, rowCrop, rowSpacingM, lateCanopy })`: herbicide allowed (eff 1); hoe on non-row → `HOE_NON_ROW_CROP`; beyond medium → `WEED_TOO_LARGE_FOR_MECHANICAL`; weeder small eff 1, hoe medium eff 1, weeder medium 0.55; fallback 0.7. Stage from `weedStageFromSeedbank`. | `src/farmbench/engine/application-constraints.ts:902, 931–1012` | source-verified |
| Tool comes from an owned machine/implement | `weedToolForOrder` selects weeder vs hoe from the owned machine/attachment; `machineCapabilityVerdict` requires a mounted `weed` implement, else `IMPLEMENT_INCOMPATIBLE` with `enablingTool: configure_machine`. | `src/farmbench/engine/application-constraints.ts:1013`; `src/farmbench/engine/scheduler/machine-capability.ts` | source-verified |
| Work order created through the public dispatcher | `start_work_order` (phase `M/A/E`, operation `'weed'`) creates an order; `activate_work_order` binds machine/operator; activation gates run through `registry-work-order-activation.ts`. | `src/farmbench/tools/registry-work-orders.ts`; `src/farmbench/tools/registry-work-order-activation.ts:907–1020` | source-verified |
| Completion applies the decision | `applyCropWorkOrderCompletion` `operation === 'weed'` recomputes `weedToolDecision`, `weedPassTimingOutcome`, calls `mechanicalSeedbankAfter(seedbank, efficacy * timing * efficacyShare, failed=false)` for allowed passes (eff 1 → `seedbank * (1 − 0.5 * eff)`), or the failure branch if disallowed, and stamps `field.weedResistance`. | `src/farmbench/engine/crop-operations.ts:1721–1868`; `src/farmbench/engine/application-constraints.ts:1091` | source-verified |
| Cost charged once through a real ledger line | `weedCompletionCharges` runs each tick in agronomy, dedupes by ledger tag `weed-pass-order:<id>`, prices via `weedPassChargeCents(tool, acres)`, and `settleAgronomyCharges` posts `crop_protection` debit / cash credit. | `src/farmbench/engine/agronomy.ts:804, 2419`; `src/farmbench/engine/application-constraints.ts:1715` | source-verified |
| Chemical path (whole field) | `applySprayWorkOrder` reduces `field.weedSeedbank`: underdose/low eff → `+0.08*(1−eff+0.5)`; large + herbicide → `max(0.35, sb*(1−0.3*eff))`; else herbicide → `sb*(1−0.5*eff)`. | `src/farmbench/engine/crop-operations.ts:1141, 1236–1258` | source-verified |
| Chemical path (zoned field, canonical opening) | Zoned spray uses `applyZoneDECommit` → `applySprayToZones` → `sprayOutcomeForCell`, which has **no** herbicide 50 % branch and writes only `zone.weedSeedbank`; `writeZonePlots`/`writeZones` do not roll it up to `field.weedSeedbank`. The scheduler also skips the whole-field completion for zoned DE ops. | `src/farmbench/engine/crop-zone-commit.ts:1886–1932, 2069–2100`; `src/farmbench/engine/spatial-nutrients-spray-health.ts:717–796, 820`; `src/farmbench/engine/scheduler/index.ts:2657–2701` | source-verified |
| Scouting gate before spraying | `sprayThresholdBlock` requires fresh matching weed scouting (45 d), above action threshold, consultation, and `resistance < 0.9`; otherwise refusal with enabling tool. | `src/farmbench/tools/registry/field-work-resistance.ts`; `src/farmbench/tools/registry/field-work.ts:356–435` | source-verified |
| Ladder disclosed with cost ordering | `scout_field` returns `weedLadder` via `weedLadderCostOrdering` + `weedToolEconomics`, `weedLadderSource: 'catalog' \| 'constants'`, advisory note. | `src/farmbench/tools/registry/field-work.ts:711–1060` | source-verified |

## Trace (mechanical path — works)

| Layer | Trace | Symbol / file | Evidence class |
| --- | --- | --- | --- |
| Public tool / action | `start_work_order` `{ operation: 'weed', tool: 'weeder' \| 'hoe', field_id, acres, ... }` (phase `M/A/E`) → `activate_work_order` | `src/farmbench/tools/registry-work-orders.ts` | source-verified |
| Registration / availability | Single registry entry; operation string validated against `WORK_ORDER_OPERATIONS` (includes `weed`). | `src/farmbench/tools/registry.ts` | source-verified |
| Handler | Creates order; activation checks implement capability/ROW spacing/canopy/seedbank threshold. | `src/farmbench/tools/registry-work-order-activation.ts:907–1020` | source-verified |
| Engine mutation | Completion applies `mechanicalSeedbankAfter`, stamps resistance, emits notice. | `src/farmbench/engine/crop-operations.ts:1721–1868` | source-verified |
| Scheduler / Night caller | Scheduler progresses orders; agronomy Night charges the pass. | `src/farmbench/engine/scheduler/index.ts`; `src/farmbench/engine/agronomy.ts:2419` | source-verified |
| Persisted state / invariants | `field.weedSeedbank` (0..1), `field.weedResistance`, ledger line; validated per tick. | `src/farmbench/engine/state/invariants.ts:750–790` | source-verified |
| Observation / alert | `get_field_status` shows lower seedbank; observation shows `weedStage`/thresholds. | `src/farmbench/tools/registry/observability.ts:441` | source-verified |
| Ledger / NAV settlement | `crop_protection` debit, cash credit via `settleAgronomyCharges`; dedup tag prevents double post. | `src/farmbench/engine/agronomy.ts:804, 2419` | source-verified |
| Repeat pass | Next tick sees reduced seedbank; a second pass is legal while `>= 0.1`. | `src/farmbench/engine/application-constraints.ts:931` | source-verified |

## Defects

- **WD-01 (High)** — zoned chemical spray: no persisted field seedbank debit, no zone 50 % kill, full charge still posted (see finding). This is the chemical half of the control decision on every canonical opening (all opening fields carry 2 zones).
- **WD-04 (Medium)** — a zone-scoped `weed` order applies `applyProportionalFieldEffect` for `weed` at each zone commit and then the whole-field `applyCropWorkOrderCompletion` at completion, double-applying the reduction (see finding).
- **WD-07 (Low)** — no `weedLadder` catalog key exists; `weedLadderSource` is always `'constants'` and the catalog override path is unreachable (see finding).
- **WD-08 (Low)** — `labourHoursPerAcre` (0.4 / 0.6 / 0.1 h) is quoted in scouting and the catalog row but never scheduled or billed; work duration comes from machine capacity (see finding).
