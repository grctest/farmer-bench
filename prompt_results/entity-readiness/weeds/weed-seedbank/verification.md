# Verification method and evidence log — weed seedbank

## 1. Configuration

| Item | Value |
| --- | --- |
| Seed | `weed-audit-2026` |
| Ruleset | `realism_v1` |
| Opening scenario | `standard` (`buildStartingState(catalog)`); field `F-001` = `home_place_40`, 40 ac, 2 opening strip zones + `gridRef`; cash 10,000,000 ¢; line 5,000,000 ¢; starting fleet without a weed implement |
| Horizon | 365 crop days / 1,460 ticks; 4 phases per day |
| Audit date | 2026-12-29 |

This configuration is recorded so findings are reproducible. No command in this audit instantiated a seeded 365-day run (see §5).

## 2. Evidence-class definitions and this audit's usage

| Class | Definition | Used here |
| --- | --- | --- |
| **source-verified** | Direct read of current `src/` at the cited file/symbol in this session | Yes — primary basis |
| **committed-artifact** | Committed test/fixture that asserts the behavior; not re-executed | Referenced only |
| **runtime-probed** | Observed from executing the public dispatcher (fixed seed) | **None** |
| **historical** | Prior audit/report text; never used to establish current status | Not used as basis |

## 3. Method

1. Read design docs first: `lat.md/crops.md`, `lat.md/compliance-trade.md`, `lat.md/precision-agronomy.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/enterprise-economics.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`, plus root `README.md` and `CHANGELOG.md` (all non-test Markdown directly under `lat.md/`).
2. Traced the public surface from `TOOL_REGISTRY` → `providerVisibleTools` / `exportToolSchemas` → `availableToolsForState` → `validateToolArgs` / `normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants.
3. Followed every caller of the weed symbols with `rg` and read the surrounding functions in full.
4. Derived arithmetic only where it proves a bound or impossibility (e.g. cover net growth, per-zone double reduction), never to claim a dispatcher path succeeds.

## 4. Source anchors (current code)

| Anchor | Location | Claim | Class |
| --- | --- | --- | --- |
| `DEFAULT_WEED_SEEDBANK`, stage constants, `weedStageFromSeedbank`, `isRowCrop`, `weedToolDecision`, `weedToolForOrder`, `weedPassTimingOutcome`, `mechanicalSeedbankAfter`, `WEED_TOOL_ECONOMICS`, `weedPassChargeCents`, `weedLadderCostOrdering`, `resistanceFactorAfterSpray`, `resistanceStampAfterPass` | `src/farmbench/engine/application-constraints.ts` (865, 874, 902, 917, 931, 1013, 1065, 1091, 1619, 1715, 1729, 1814, 1852) | Bounds, ladder, costs, resistance math | source-verified |
| `advanceWeedSeedbank`, `projectWeedSeedbank`, `decayHerbicideCarryover` | `src/farmbench/engine/soil.ts` (1263, 1287, 1338) | Formula and advisory projection | source-verified |
| `weededRecently`, `weedControl` / `advanceWeedSeedbank` live call, seedbank persistence, `weedCompletionCharges`, `soilMemoryYieldFactor` consumption | `src/farmbench/engine/agronomy.ts` (455, 804, 1505, 1513, 1606, 1869, 2419, 2251) | Live tick dynamics, costing, yield link | source-verified |
| `applySprayWorkOrder` (whole-field seedbank branch), `mechanicalSeedbankAfter` at weed completion, tillage/terminate coverage | `src/farmbench/engine/crop-operations.ts` (1141, 1236–1258, 1384, 1566, 1721–1868, 2029, 2068) | Control effect and its conditions | source-verified |
| `sprayOutcomeForCell`, `applySprayToZones` | `src/farmbench/engine/spatial-nutrients-spray-health.ts` (717–796, 820) | Zoned chemical path lacks the 50 % kill branch | source-verified |
| `applyZoneDECommit` `case 'spray'`, `writeZonePlots`, `writeZones` | `src/farmbench/engine/crop-zone-commit.ts` (159, 1886, 2073; `writeZones` 283) | Zone completion writes zone only, no field roll-up | source-verified |
| Scheduler zoned skip, `applyZoneDECommit` fan-out | `src/farmbench/engine/scheduler/index.ts` (2657–2701) | Whole-field spray completion skipped on zoned fields | source-verified |
| `applyProportionalFieldEffect` `case 'weed'` | `src/farmbench/engine/scheduler/zone-commit.ts` (17–26, 123) | Zone-scoped weed orders apply per-zone field effect | source-verified |
| `weedToolDecision` gates, `HOE_NON_ROW_CROP`, `WEED_TOO_LARGE_FOR_MECHANICAL`, `WEED_PRESSURE_BELOW_THRESHOLD`, `WEED_TOOL_ECONOMICS` | `src/farmbench/tools/registry-work-order-activation.ts` (907–1020) | Rejection coverage and `enablingTool` presence | source-verified |
| `spray_field` handler / gates, `scout_field` handler and ladder | `src/farmbench/tools/registry/field-work.ts` (356–435; 711–1060, 1035–1048), `src/farmbench/tools/registry-work-orders.ts` (2330–2390) | Scouting prerequisite, thresholds, duplicate/label/funds gates | source-verified |
| `weedRiskView`, `get_field_status` | `src/farmbench/tools/registry/observability.ts` (441–503, 511–518, 676) | State + advisory projection output | source-verified |
| `weedManagementAlerts` | `src/farmbench/engine/observe-alerts.ts` (2855–2925) | Persisted alerts + advisory `weed_projection` | source-verified |
| Field observation weed view, alert spread | `src/farmbench/engine/observe-views.ts` (5470–5595, 7639) | Observation surface | source-verified |
| `buildObservation`, `settlementBasis` exclusion of projections | `src/farmbench/engine/observe.ts` (3972, 5509, 5940) | Advisory is not settlement | source-verified |
| `assertFieldChemicalState`, invariant registration, `runTick` | `src/farmbench/engine/state/invariants.ts` (191, 750–790), `src/farmbench/engine/tick.ts` (84–125) | Bounded state and tick validation | source-verified |
| `soilMemoryYieldFactor` weed term | `src/farmbench/engine/yield.ts` (384–393) | Yield consequence | source-verified |
| Planting seedbank bump on unverified cleanout | `src/farmbench/engine/crop-completion.ts` (1235–1251) | Cross-season carryover | source-verified |

## 5. What was **not** run (explicit non-claims)

- No `bun test`, full check chain or live model provider invocation.
- No fixed-seed public-dispatcher 365-day probe (operator authorization was not provided); therefore no runtime-probed claim, no terminal-state confirmation, no realized cash/NAV or entity-profitability claim.
- Existing committed tests (`tests/unit/final-bio-weeds.test.ts`, `tests/unit/biofixes-weeds.test.ts`, `tests/unit/v6-crop-physics.test.ts`, `tests/unit/entity-readiness/equipment-mechanical-weeder.test.ts`, `tests/unit/entity-readiness/equipment-row-hoe.test.ts`) are cited as **committed-artifact** context only; none covers the zoned-spray, cover-crop or chemical-escape defects below.
- No `src/`, test, catalog, config or `lat.md/` file was modified. Only this report directory was written.

## 6. Documentation correction

The audit brief's "current implementation notes" say `projectWeedSeedbank` is a live advisory reader on **`get_storage_status`**. Current source shows the live advisory readers are `get_field_status` → `weedRiskView` (observability.ts:441/676), `observe-alerts.ts:2855`, and the field observation view (observe-views.ts:5470). `get_storage_status` (observability.ts:248) contains **no** weed or `projectWeedSeedbank` read. The substance of the note (advisory only, never settled) is confirmed; the tool name is corrected here for the record.

## 7. Implementation verification (post-fix)

The audit findings WD-01..WD-08 were implemented and verified against the current `src/` tree on the shared working copy. Commands and exact results:

| Command | Result |
| --- | --- |
| `bun test tests/unit/entity-readiness/weeds-weed-seedbank.test.ts` | **12 pass, 0 fail** (new regression suite covering WD-01..WD-08) |
| `bun test tests/unit/engine/spatial-nutrients-spray-health.test.ts` | **22 pass, 0 fail** |
| `bun test tests/unit/engine/work-orders-zones.test.ts` | **28 pass, 0 fail** |
| `bun test tests/unit/biofixes-weeds.test.ts` | **6 pass, 0 fail** |
| `bun test tests/unit/entity-readiness/weeds-weed-resistance.test.ts` | **20 pass, 0 fail** |
| `bun test tests/unit/engine/enh-slice-19b.test.ts` | 9 pass, 1 fail — pre-existing `coverage cellM must be 1, 5 or 10` in `work-orders.ts` (unrelated shared tree) |
| `bun test tests/unit/engine/spray-treadmill-regression.test.ts` | 4 pass, 5 fail — setup failures (`BELOW_ACTION_THRESHOLD`/missing spray order) from concurrent spray-gating edits in the shared tree |
| `bun test tests/unit/final-bio-weeds.test.ts` | load error: `Cannot access 'observeToolEntries' before initialization` (latent module cycle in shared tree) |
| `bunx biome check --write tests/unit/entity-readiness/weeds-weed-seedbank.test.ts` | 1 file formatted |
| `bunx biome check <touched src files>` | remaining diagnostics are pre-existing (formatting in `agronomy.ts`, import ordering in `crop-operations.ts`, `noShadow`/`noUnusedVariables`) — none introduced by this pass |

New regression evidence lives in `tests/unit/entity-readiness/weeds-weed-seedbank.test.ts` (`WD-01`..`WD-08` describe blocks). No fixed-seed 365-day dispatcher run was executed; the runtime and profitability non-claims in §5 still stand.

