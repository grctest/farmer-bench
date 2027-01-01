# Verification

Re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree.
Evidence class: **source-verified** for every row unless stated otherwise.
**No runtime probe was run** (no `bun test`, no full check chain, no live model
provider); a fixed-seed public-dispatcher probe requires explicit operator
authorization and was not performed.

## Run identity

| Field | Value |
|---|---|
| Horizon | 365 days (`yearIndex * 365 + day`, four phases/day) |
| Ruleset | `realism_v1` — the sole literal in `src/farmbench/engine/state/advanced-systems-state.ts#RulesetId` |
| Seed | not run |
| Opening scenario | `src/farmbench/engine/scenario.ts#buildStartingState` — `H-001`, `layer`, 60 head, health 100, no care ledger, no `waste` seam, no predation seam |
| Livestock detail | `individual` (`src/farmbench/engine/run-config.ts#resolveLivestockDetail`) |

## Source symbol anchors (all 43 from the prompt)

| Anchor | File present | Symbol present | Exported | Evidence |
|---|---|---|---|---|
| `src/farmbench/tools/registry/predation.ts#predationToolEntries` | yes | yes | yes | source-verified |
| `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries` | yes | yes | yes | source-verified |
| `src/farmbench/tools/registry/operations.ts#operationsToolEntries` | yes | yes | yes | source-verified |
| `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | yes | yes | yes | source-verified |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | yes | yes | yes | source-verified |
| `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | yes | yes | yes | source-verified |
| `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` | yes | yes | yes | source-verified |
| `src/farmbench/runner/tool-validation.ts#validateToolArgs` | yes | yes | yes | source-verified |
| `src/farmbench/runner/dispatcher.ts#invokeTool` | yes | yes | yes | source-verified |
| `src/farmbench/engine/livestock-husbandry.ts#disposalClock` | yes | yes | yes | source-verified |
| `src/farmbench/engine/livestock-husbandry.ts#staleDisposalClock` | yes | yes | yes | source-verified |
| `src/farmbench/engine/livestock-husbandry.ts#LATE_DISPOSAL_FINE_CENTS` | yes | yes | yes | source-verified |
| `src/farmbench/engine/livestock-husbandry.ts#disposalCompoundCharge` | yes | yes | yes | source-verified |
| `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_CAP_CENTS` | yes | yes | yes | source-verified |
| `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_PATHOGEN` | yes | yes | yes | source-verified |
| `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding` | yes | yes | yes | source-verified |
| `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS` | yes | yes | yes | source-verified |
| `src/farmbench/engine/finance/lifecycle-night.ts#disposalCompoundingNight` | yes | yes | yes | source-verified |
| `src/farmbench/engine/finance-system.ts#createFinanceSystem` | yes | yes | yes | source-verified |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | source-verified |
| `src/farmbench/core/rng.ts#RNG_STREAMS` | yes | yes | yes | source-verified |
| `src/farmbench/engine/predation.ts#DISPOSAL_METHODS` | yes | yes | yes | source-verified |
| `src/farmbench/engine/predation.ts#chooseDisposalMethod` | yes | yes | yes | source-verified |
| `src/farmbench/engine/predation.ts#predationIntroductionMultiplier` | yes | yes | yes | source-verified |
| `src/farmbench/engine/predation.ts#advancePredationNight` | yes | yes | yes | source-verified |
| `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` | yes | yes | yes | source-verified |
| `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` | yes | yes | yes | source-verified |
| `src/farmbench/engine/waste-system.ts#deadStockDeadlineHours` | yes | yes | yes | source-verified |
| `src/farmbench/engine/waste-system.ts#deadStockCompliance` | yes | yes | yes | source-verified |
| `src/farmbench/engine/waste-system.ts#noticeFineCents` | yes | yes | yes | source-verified |
| `src/farmbench/engine/waste-system.ts#WASTE_DUTY_REGULATIONS` | yes | yes | yes | source-verified |
| `src/farmbench/engine/waste-system.ts#wasteDutyCostCents` | yes | yes | yes | source-verified |
| `src/farmbench/engine/waste-system.ts#pollutionLiabilityCents` | yes | yes | yes | source-verified |
| `src/farmbench/engine/waste-system.ts#pollutionRiderPremiumCents` | yes | yes | yes | source-verified |
| `src/farmbench/engine/waste-system.ts#SPILL_RESPONSE_HOURS` | yes | yes | yes | source-verified |
| `src/farmbench/engine/waste-system.ts#sampleWasteDutiesForInspection` | yes | yes | yes | source-verified |
| `src/farmbench/engine/waste-system.ts#wasteInspectionOutcome` | yes | yes | yes | source-verified |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | source-verified |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | source-verified |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | source-verified |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | source-verified |
| `src/farmbench/engine/state/invariants-livestock.ts#assertPredationState` | yes | yes | yes | source-verified |
| `src/farmbench/engine/state/invariants-waste.ts#assertWasteState` | yes | yes | yes | source-verified |

All 43 anchors resolve in current source: 0 missing, 0 unexported.

## Additional source files read (beyond the anchor list)

- `src/farmbench/engine/care.ts` — `pairedDisposalClear`, `recordCareTask`, `recordDisposalCareTask`, `MAX_CARE_TASK_RECORDS`
- `src/farmbench/engine/livestock-movements.ts` — `appendHerdMovement`, `HERD_MOVEMENT_CAP`
- `src/farmbench/engine/livestock-sale-gate.ts` — `livestockSaleGate`, `livestockSaleEnablingTool`
- `src/farmbench/tools/livestock/registry-livestock.ts` — `liveHeadSaleGateBlock`, `MANAGE_LIVESTOCK_ACTIONS`
- `src/farmbench/engine/automation.ts` — `advanceWasteInspectionNight`, `runNightAutomations`
- `src/farmbench/engine/finance/lending-night.ts` — `advanceWasteNightTick` caller
- `src/farmbench/engine/scheduler/index.ts` — `runNightAutomations` Night caller
- `src/farmbench/engine/observe-views.ts` — `buildSalesObservationSlices` (`disposal` slice)
- `src/farmbench/engine/observe-alerts.ts` — `noticeEnablingTool` map
- `src/farmbench/engine/state/invariants-extra.ts` — `disposalCompoundedMovementIds` checks
- `src/farmbench/engine/scenario.ts` — opening state (no `waste` seam)
- `src/farmbench/engine/run-config.ts` — `resolveLivestockDetail` default `individual`
- `src/farmbench/engine/state/advanced-systems-state.ts` — `RulesetId = 'realism_v1'`
- `tests/unit/engine/chunk-t7-disposal.test.ts` — committed-artifact lead (dormant `standard` expectations)

## lat.md references read

`lat.md/livestock-systems.md`, `lat.md/environmental-systems.md`,
`lat.md/livestock.md`, `lat.md/finance-night.md`,
`lat.md/compliance-trade.md`, `lat.md/community-welfare.md`,
`lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`,
`lat.md/state-seams.md`, `lat.md/invariants.md`, `lat.md/simulation.md`,
`lat.md/scoring.md`, `lat.md/lat.md`, `lat.md/provenance-integrity.md`,
plus root `README.md` and `CHANGELOG.md`. All present.

## Stage evidence matrix

| Stage | Gate | Result | Evidence class | Primary symbols |
|---|---|---|---|---|
| 01 Orientation | Exposed / Reachable | pass | source-verified | `buildSalesObservationSlices`, `disposalCompoundingPreview`, `predationAlerts` |
| 01 Orientation | Observable | partial (DS-02, F6) | source-verified | `observe-views.ts` disposal slice `enablingTool` |
| 02 Deadlines | Effective | partial (F2, F7) | source-verified | `disposalClock`, `staleDisposalClock`, `deadStockDeadlineHours` |
| 03 Method choice | Executed | pass | source-verified | `animalCareToolEntries` dispose branch, `chooseDisposalMethod` |
| 03 Method choice | Effective / Repeatable | fail (F1, F4) | source-verified | `pairedDisposalClear`, `MAX_CARE_TASK_RECORDS`, `HERD_MOVEMENT_CAP` |
| 04 Compounding | Executed / Settled | pass (source) | source-verified | `advanceDisposalCompounding`, `payOrAccrue`, `disposalCompoundingNight`, `createFinanceSystem` |
| 04 Compounding | Ruleset | not gated; default-on | source-verified | `RulesetId = 'realism_v1'`, `enableDisposalCompounding` |
| 05 Pathogen risk | Effective | partial (F4, F5) | source-verified | `predationIntroductionMultiplier`, `advanceHerdDisease`, `livestockSaleGate` |
| 06 Inspection | Executed | two disagreeing callers (F3 / DS-04) | source-verified | `advanceWasteNightTick`, `advanceWasteInspectionNight`, `wasteInspectionOutcome` |
| 06 Inspection | Observable | no preview (DS-04) | source-verified | `sampleWasteDutiesForInspection`, `wasteInspectionOutcome` |
| 07 Profit | Economic result | not verifiable | source-verified arithmetic only | `DISPOSAL_METHODS`, `LATE_DISPOSAL_FINE_CENTS`, `disposalCompoundCharge` |

## What was NOT verified

- **No runtime probe:** no fixed-seed 365-day dispatcher run, no `bun test`,
  no full check chain, no provider. The claim "a correct agent can complete a
  365-day season" is not established.
- **No economic claim:** persona profitability on any seed is not asserted;
  the profit page is source arithmetic.
- **No live behaviour confirmation** for: Night ordering hash stability, the
  double-inspection double-charge in a real tick, the care-ledger eviction
  resurrection in a real run, and the `disposal.avian` draw outcomes.
- **Opening state** was read from source, not instantiated.

## Methods

- Every prompt anchor was resolved against the working tree (file presence,
  symbol presence, exported).
- Tool surface traced through `TOOL_REGISTRY` → `providerVisibleTools` /
  `exportToolSchemas` → `availableToolsForState` → `normalizeToolArgKeys` /
  `validateToolArgs` → `invokeTool` → handler → engine mutation → Night /
  scheduler → observation → ledger / NAV → invariants.
- No source, test, catalog, config, or `lat.md/` file was modified. Prior report
  contents were overwritten; `prior/` and `probes/` (if present) were left
  untouched.

---

## Post-remediation verification (2026-12-31)

Exact commands run and results:

| Command | Result |
|---|---|
| `bun test tests/unit/dead-stock-v6-findings.test.ts` | PASS — 11 pass, 0 fail (47 expect calls) |
| `bun test tests/unit/engine/predation.test.ts` | PASS — 11 pass, 0 fail |
| `bun test tests/unit/entity-readiness/animals-broiler-consequences.test.ts` | PASS — 23 pass, 0 fail |
| `bun test tests/unit/v6-livestock-sales.test.ts` | 20 pass, 1 fail — unrelated pre-existing `quarantineUntilDay` test |
| `bunx biome check` on the 15 touched files | 0 errors, 7 pre-existing warnings |
| `lat check` | 262 pre-existing repo-wide errors; edits did not add new broken wiki links |

Regression coverage added in `tests/unit/dead-stock-v6-findings.test.ts`:
F1 (care-ledger eviction durability), F2 (oldest-death backlog pricing),
F4 (predation disposal retires dead individuals), F5 (free method does not cut
risk), F6 (observation slice enablingTool + outstandingCarcasses + pairing),
F7 (deadline note text), F9 (phase-granular hours), F10 (same-phase rejection),
F11 (quarantined enteric outbreak), F12 (seeded waste seam triggers inspection),
F13 (standing hit applied).

Not run (per scope): full suite, whole-repo type check, builds, golden
regeneration. Pre-existing blockers observed: `chunk-t7-disposal.test.ts` module
load cycle in `animal-enterprises.ts`, and an unrelated failing test in
`v6-livestock-sales.test.ts`.
