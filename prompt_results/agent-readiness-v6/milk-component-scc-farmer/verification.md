# Verification

Source re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree.
No runtime probe was run (no fixed-seed dispatcher probe; no live model provider).

## Method

- Read all non-test Markdown directly under `lat.md/` plus root `README.md` and
  `CHANGELOG.md`; treated `tool-catalog.md`, `tool-plumbing.md`, `tools.md` as the
  implementation map.
- For every prompt anchor: file present, symbol present, exported, and identifier
  occurrence count across `src/` (a count of 1 means declaration only → no caller).
- Traced the public surface: `TOOL_REGISTRY` → `availableToolsForState` →
  `exportToolSchemas` → `fallbackArgKeysFor` → `normalizeToolArgKeys` →
  `validateToolArgs` → `invokeTool` → handler → engine mutation → Night tick →
  observation → ledger/scoring → invariants.
- Evidence classes: `source-verified` only; no `runtime-probed` or
  `committed-artifact` claims.

## Source symbol anchors

| Anchor | File | Symbol | Exported | Occ. in `src/` |
|---|---|---|---|---|
| `tools/livestock/livestock.ts#livestockToolEntries` | yes | yes | yes | 4 |
| `tools/registry/animal-care.ts#animalCareToolEntries` | yes | yes | yes | 3 |
| `tools/registry/herd-health.ts#herdHealthToolEntries` | yes | yes | yes | 3 |
| `tools/livestock/registry-livestock.ts#sellLivestockProduct` | yes | yes (re-export) | yes | 9 |
| `tools/registry.ts#TOOL_REGISTRY` | yes | yes | yes | 12 |
| `tools/registry.ts#availableToolsForState` | yes | yes | yes | 3 |
| `tools/registry.ts#exportToolSchemas` | yes | yes | yes | 13 |
| `tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | yes | yes | yes | 7 |
| `tools/registry-types.ts#normalizeToolArgKeys` | yes | yes | yes | 7 |
| `runner/tool-validation.ts#validateToolArgs` | yes | yes | yes | 3 |
| `runner/dispatcher.ts#invokeTool` | yes | yes | yes | 39 |
| `engine/dairy-operations.ts#dailyMilkKg` | yes | yes | yes | 10 |
| `engine/dairy-operations.ts#lactationCurveFraction` | yes | yes | yes | **1** |
| `engine/dairy-operations.ts#shouldDryOff` | yes | yes | yes | 5 |
| `engine/dairy-operations.ts#dryOffEconomics` | yes | yes | yes | 4 |
| `engine/dairy-operations.ts#rebreedingStatus` | yes | yes | yes | 6 |
| `engine/livestock-tick.ts#advanceHerdForTick` | yes | yes | yes | 3 |
| `tools/livestock/registry-livestock-husbandry.ts#manageLivestockHusbandry` | yes | yes | yes | 3 |
| `engine/dairy-operations.ts#deriveMilkComponents` | yes | yes | yes | 13 |
| `engine/dairy-operations.ts#milkComponentPricing` | yes | yes | yes | 7 |
| `engine/dairy-operations.ts#milkSccDiscountFactor` | yes | yes | yes | 4 |
| `engine/dairy-operations.ts#milkSettlementValueCents` | yes | yes | yes | 4 |
| `engine/calibrated-livestock.ts#CALIBRATED_DAIRY` | yes | yes | yes | 38 |
| `engine/calibrated-livestock.ts#woodLactationYieldLbPerDay` | yes | yes | yes | 4 |
| `engine/calibrated-livestock.ts#sccPriceAdjustmentCentsPerCwt` | yes | yes | yes | 4 |
| `engine/calibrated-livestock.ts#dairyDryOffDue` | yes | yes | yes | 13 |
| `engine/herd-health-programme.ts#HEALTH_TASKS` | yes | yes | yes | 6 |
| `engine/herd-health-programme.ts#scheduleHealthProgramme` | yes | yes | yes | 4 |
| `engine/herd-health-programme.ts#runHealthDiagnostic` | yes | yes | yes | 3 |
| `engine/herd-health-programme.ts#dueHealthTasks` | yes | yes | yes | 4 |
| `engine/dairy-operations.ts#dairyTankTick` | yes | yes | yes | 3 |
| `engine/dairy-operations.ts#nextTankTempC` | yes | yes | yes | 2 |
| `engine/dairy-operations.ts#tankDumpShare` | yes | yes | yes | 12 |
| `engine/dairy-operations.ts#tankDumpNotice` | yes | yes | yes | 5 |
| `engine/dairy-operations.ts#milkAndBlock` | yes | yes | yes | 9 |
| `tools/livestock/registry-livestock.ts#manageLivestock` | yes | yes | yes | 8 |
| `engine/livestock-health.ts#checkLivestockSaleAllowed` | yes | yes | yes | 22 |
| `engine/food-safety.ts#matchingWithdrawalActive` | yes | yes | yes | 20 |
| `engine/livestock-sale-gate.ts#livestockSaleGate` | yes | yes | yes | 13 |
| `engine/observe.ts#buildObservation` | yes | yes | yes | 16 |
| `engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 516 |
| `engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 26 |
| `engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 28 |
| `engine/state/invariants-livestock.ts#assertLivestock` | yes | yes | yes | 5 |
| `engine/dairy-operations.ts#headWeightedTankTempC` | yes | yes | yes | 2 |
| `engine/dairy-operations.ts#milkSettlementMultiplier` | yes | yes | yes | 5 |
| `engine/dairy-operations.ts#milkGrade` | yes | yes | yes | 8 |
| `engine/dairy-operations.ts#milkPayableCeiling` | yes | yes | yes | 4 |
| `engine/dairy-operations.ts#milkSpoilageShare` | yes | yes | yes | 4 |
| `engine/dairy-operations.ts#bulkTankObservation` | yes | yes | yes | 12 |
| `engine/dairy-operations.ts#coolerForHerdWithTank` | yes | yes | yes | 5 |
| `engine/dairy-operations.ts#bulkTankOccupancyLitres` | yes | yes | yes | 3 |
| `engine/dairy-operations.ts#milkOutletBlock` | yes | yes | yes | 3 |
| `engine/workforce.ts#workerSkillFactor` | yes | yes | yes | 9 |
| `engine/routine-husbandry.ts#routineOperatorSkill` | yes | yes | yes | 7 |
| `engine/livestock-reportable.ts#milkHoldStatus` | yes | yes | yes | 9 |

## Caller-less exports (zero-caller anchors)

| Anchor | Occurrences | Note |
|---|---|---|
| `engine/dairy-operations.ts#lactationCurveFraction` | 1 (declaration only) | MC-07; live curve is `woodLactationYieldLbPerDay` |

## Source files cited

All present: `calibrated-livestock.ts`, `dairy-operations.ts`, `food-safety.ts`,
`herd-health-programme.ts`, `ledger.ts`, `livestock-health.ts`,
`livestock-sale-gate.ts`, `livestock-tick.ts`, `livestock-tick-helpers.ts`,
`livestock-welfare.ts`, `livestock-reportable.ts`, `observe.ts`, `observe-views.ts`,
`observe-alerts.ts`, `scoring.ts`, `state/invariants.ts`,
`state/invariants-livestock.ts`, `runner/dispatcher.ts`, `runner/tool-validation.ts`,
`tools/input-schema-fallbacks.ts`, `tools/livestock/livestock.ts`,
`tools/livestock/registry-livestock.ts`,
`tools/livestock/registry-livestock-husbandry.ts`,
`tools/livestock/registry-livestock-sales.ts`, `tools/registry.ts`,
`tools/registry/foundation.ts`, `tools/registry/observability.ts`,
`tools/registry/animal-care.ts`, `tools/registry/herd-health.ts`,
`tools/registry/markets.ts`, `tools/registry/community.ts`,
`engine/community.ts`, `engine/state/herd-state.ts`,
`engine/state/invariants-sensing-marketing-water.ts`,
`engine/state/invariants-foundation.ts`, `engine/livestock-cohorts.ts`,
`engine/value-added-processing.ts`.

## lat.md references

All resolved: `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `livestock.md`,
`livestock-systems.md`, `compliance-trade.md`, `marketing-channels.md`,
`finance.md`, `tool-domains.md`, `state-seams.md`, `invariants.md`,
`simulation.md`, `scoring.md`, `lat.md`, `provenance-integrity.md`.

## Verification limits

- No fixed-seed public-dispatcher probe was authorized or run, so every stage
  outcome is source-only. Source-derived arithmetic can establish formulas and
  reachability, not that a dispatcher path succeeds at runtime.
- No `bun test`, full check chain, or live model provider was run.
- `src/`, `tests/`, catalogs, config and `lat.md/` were not modified.
