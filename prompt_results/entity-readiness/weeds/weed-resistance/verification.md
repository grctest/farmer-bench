# Verification — weed-tool ladder and resistance

## Evidence classes used

- **source-verified** — derived by direct reads and caller-census greps of the
  current tree during this audit.
- **source-derived** — arithmetic/control-flow consequences of current source
  (e.g. what a charge would be); not a run result.
- **committed-artifact** — checked-in files dated before this audit; treated as
  historical context, not proof of today's behavior.
- **runtime-probed** — **none**. No dispatcher/LLM run was executed.
- **historical** — prior report files in this folder, used only as leads.

## Design docs read (section 1)

The section-1 focus set of `lat.md/` docs — `crops.md`,
`compliance-trade.md`, `precision-agronomy.md`, `enterprise-economics.md`,
`finance-night.md`, `scoring.md`, and the current implementation-map docs
`tool-catalog.md`, `tool-plumbing.md`, `tool-domains.md`, `tools.md` — plus
root `README.md` and `CHANGELOG.md` (all non-test Markdown; `lat.md/tests/**`
and `lat.md/.cache/**` excluded). Other `lat.md/` topic files were not needed
for this single entity. `plans/` and `deferred/` were not used to establish
current status (a `core_plans` grep hit for `projectResistanceTrajectory` was
treated as historical only).

## Source files read / symbols checked (section 4)

- `engine/application-constraints.ts` — `resistanceFactorAfterSpray` (1785–1806),
  `RESISTANCE_SAME_MODE_TRIP` (1774), `RESISTANCE_UNDERDOSE_INCREMENT` (1777),
  `+0.05` tank-mix (1804), `RESISTANCE_ACCRUAL_PER_SAME_MODE_PASS` (1816),
  `resistanceStampAfterPass` (1823), `crossFieldResistanceUplift` (1858),
  `weedToolDecision` (912–967), `WEED_TOOL_ECONOMICS` (1600–1610),
  `weedPassChargeCents` (1696), `weedLadderCostOrdering` (1710),
  `weedStageFromSeedbank` (883), `carryoverPlantBackMet` (438),
  `scoutingVisibleResistance` (1874), `DUPLICATE_SPRAY` (1138).
- `engine/agronomy.ts` — `fieldMoaResistance` (623–732, call sites 669/720),
  `priorYearSpraysByMode` (531–567), `priorYearResistanceAdvisory` (582),
  `weedCompletionCharges` (776–842), `weedChargeOrderTag` /
  `ledgerRecordsWeedOrder` / `withWeedOrderTags` (740–769), nightly seedbank /
  carryover writers (1481/1493), charge settlement (2213–2226),
  `fieldMoaResistance` used for efficacy at 1713.
- `engine/spatial-nutrients-spray-health.ts` — `applySprayToZones` zone
  spray, resistance caller at 860, `weedToolDecision` caller at 756.
- `engine/pests.ts` — `projectResistanceTrajectory` (1294–1329),
  `pestTreatmentChargeCents` (295), `PEST_PROFILES.waterhemp` (476–489, 1,800¢/ac),
  `treatmentProfileForGuild` (586–618), `pestGuildForProduct` (572).
- `engine/soil.ts` — `advanceWeedSeedbank` (1263), `projectWeedSeedbank` (1287),
  `decayHerbicideCarryover` (1338).
- `engine/crop-operations.ts` — `weedResistanceForOrder` (181–252),
  `weedToolDecision` application at 1676–1679, completion effects 1713–1819,
  `applySprayWorkOrderCore` cost path (863–942).
- `engine/agronomy-charges.ts` — `settleAgronomyCharges` (26–108).
- `tools/registry/field-work-resistance.ts` — full file (270 lines):
  `sprayResistanceDecision`, `sprayThresholdBlock`, `RESISTANCE_LIMIT`,
  `SCOUT_REQUIRED`, `withRecordedSprayMode`.
- `tools/registry-work-orders.ts`, `registry-work-order-activation.ts`,
  `registry/scheduler.ts` — work-order creation/binding, weed implement
  resolution, failure codes.
- `tools/registry/field-work.ts` (scout), `tools/registry/observability.ts`
  (`weedRiskView`, `get_field_status`), `engine/observe-alerts.ts`
  (`fieldDecisionProjection`, weed alerts), `engine/observe.ts#buildObservation`,
  `engine/tick.ts#runTick`, `engine/state/invariants.ts#assertFieldChemicalState`.
- `tools/registry.ts` (`TOOL_REGISTRY`, `TOOL_BY_NAME`, `providerVisibleTools`,
  `availableToolsForState`, `exportToolSchemas`),
  `runner/dispatcher.ts` (`invokeTool`, `invokeToolCore`, `normalizeToolArgKeys`,
  `validateToolArgs`, idempotency, `harnessErrors`),
  `tools/tool-codes.ts` (`RESISTANCE_LIMIT`, `WEED_RESISTANCE_LIMIT`,
  `DUPLICATE_SPRAY`, `HOE_NON_ROW_CROP`, `WEED_TOO_LARGE_FOR_MECHANICAL`).
- `runner/lifecycle-drivers-environmental.ts` — `weedCareLens`,
  `v6-spray-resistance-care-farmer` and companion lenses (1794–1823).

## Caller-census results (source-verified)

| Symbol | Production callers | Other callers |
|---|---|---|
| `resistanceFactorAfterSpray` | `agronomy.ts:669,720`; `spatial-nutrients-spray-health.ts:860` | `pests.ts:1320` (inside `projectResistanceTrajectory` itself) |
| `fieldMoaResistance` | `field-work-resistance.ts:32`; `invariants.ts:714`; `agronomy.ts:1713`; `observe-alerts.ts:2555,4010` | — |
| `projectResistanceTrajectory` | **none** | `tests/unit/engine/pests.test.ts` only |
| `projectWeedSeedbank` | `observability.ts:484`; `observe-alerts.ts:2531` (both advisory) | — |
| `advanceWeedSeedbank` / `decayHerbicideCarryover` | `agronomy.ts:1481` / `:1493` | — |
| `resistanceStampAfterPass` / `crossFieldResistanceUplift` | `crop-operations.ts:211` / `:237` | — |
| `weedToolDecision` | `crop-operations.ts:1679`; `spatial-nutrients-spray-health.ts:756` | re-export at `:1262` |
| `weedPassChargeCents` | `agronomy.ts:825` | — |
| `pestTreatmentChargeCents` | `agronomy.ts:826,835` | — |

## Configuration recorded

Seed `3` (fixed), ruleset `standard`, canonical opening with a row-crop field
carrying the `waterhemp` weed profile and `weedSeedbank = 0.15`, 365-day
horizon (4 phases/day). No fixed-seed dispatcher probe was run.

## Not done

- No `bun test`, npm test, check chain, CI or harness execution (operator
  forbids tests to save compute).
- No fixed-seed dispatcher probe (no explicit operator authorization).
- No live model provider / LLM API call.
- No source, test, catalog, config or `lat.md/` modification — this audit
  writes only the report files in this folder.

## Result

Overall **Partially functional**. Technical support for the current-season
weed-tool ladder and same-mode resistance loop is fully present and
source-verified (live dynamics, live callers, real work order and ledger,
bounded persistence, specific failure codes). The published multi-season
resistance projection still has no production caller (WR-01), two disclosure /
recovery-quality defects remain (WR-03, WR-05), the chemical ladder cost is
advisory-only (WR-04), and economic viability plus a 365-day terminal run are
**not verifiable** from a source-only audit. Open findings: 2 Medium, 2 Low;
1 prior Low finding resolved.
