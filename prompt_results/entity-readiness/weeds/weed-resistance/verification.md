# Verification

Re-derived on 2026-12-29 against the current `src/` and `lat.md/` tree.
**No runtime probe was run**: the prompt allows a fixed-seed dispatcher probe only with explicit
operator authorization, and none was granted in this task.

## Fixed audit context

| Item | Value | Source |
|---|---|---|
| Seed | `farmbench` | default `context?.seed ?? 'farmbench'` in `field-work.ts` / `agronomy.ts` |
| Ruleset | `realism_v1` | `src/farmbench/engine/run-config.ts:236` |
| Opening scenario | shipped catalog, `buildStartingState`, lease `home_place_40`, field `F-001` (40 ac, class B) | `src/farmbench/engine/scenario.ts:522,702` |
| Horizon | 365 days = 1,460 ticks (4 phases/day) | `clock.ts`, `core/calendar.ts` |
| Runtime probe | not performed | — |

## Source anchors

All cited paths and symbols exist and are exported where the report cites them.

| Anchor | Present | Exported | Files | Occurrences (`src/`) | Live caller verified |
|---|---|---|---|---|---|
| `engine/soil.ts#advanceWeedSeedbank` | yes | yes | 6 | 10 | `agronomy.ts:1513` tick |
| `engine/soil.ts#decayHerbicideCarryover` | yes | yes | 5 | 8 | `agronomy.ts:1525` tick |
| `engine/soil.ts#projectWeedSeedbank` | yes | yes | 5 | 10 | advisory reads only |
| `engine/application-constraints.ts#resistanceFactorAfterSpray` | yes | yes | 6 | 11 | `agronomy.ts:691,742`; `spatial-nutrients-spray-health.ts:872` |
| `engine/application-constraints.ts#weedToolDecision` | yes | yes | 3 | 7 | `crop-operations.ts:1728`; `spatial-nutrients-spray-health.ts:765` |
| `engine/application-constraints.ts#WEED_TOOL_ECONOMICS` | yes | yes | 1 | 7 | read via `weedToolEconomics` |
| `engine/application-constraints.ts#weedPassChargeCents` | yes | yes | 2 | 3 | `agronomy.ts:851` |
| `engine/pests.ts#projectResistanceTrajectory` | yes | yes | 2 | 3 | `observability.ts:3036` read-only tool |
| `engine/agronomy.ts#fieldMoaResistance` | yes | yes | 6 | 14 | tick + gate + observation |
| `engine/observe-alerts.ts#weedManagementAlerts` | yes | yes | 2 | 3 | `observe-views.ts:7639` |
| `engine/application-constraints.ts#carryoverPlantBackMet` | yes | yes | 2 | 3 | `field-work.ts:308` |
| `engine/pests.ts#pestTreatmentChargeCents` | yes | yes | 3 | 6 | `agronomy.ts:850`, `registry-work-orders.ts:2377` |
| `engine/beneficials.ts#MIN_SUPPRESSION` | yes | yes | 1 | 3 | `beneficials.ts` |
| `engine/tick.ts#runTick` | yes | yes | 6 | 8 | run loop |
| `engine/observe.ts#buildObservation` | yes | yes | 15 | 34 | observation slot |
| `engine/state/invariants.ts#assertStateInvariants` | yes | yes | 15 | 30 | inside `runTick` |
| `engine/state/invariants.ts#assertFieldChemicalState` | yes | yes | 1 | 2 | hub entry `:191` |

## Caller matrix (exact)

| Helper | Production callers | Settlement? |
|---|---|---|
| `resistanceFactorAfterSpray` | `agronomy.ts#fieldMoaResistanceDetail` (`:691`, `:742`), `spatial-nutrients-spray-health.ts#applySprayToZones` (`:872`), `observe-alerts.ts#fieldDecisionProjection` (`:4807`), `pests.ts#projectResistanceTrajectory` (`:1334`) | yes (via field quality ceiling) |
| `weedToolDecision` | `crop-operations.ts:1728`, `spatial-nutrients-spray-health.ts:765` (re-exported at `:1275`) | yes |
| `weedPassChargeCents` | `agronomy.ts:851` (`weedCompletionCharges`) | yes |
| `advanceWeedSeedbank` | `agronomy.ts:1513`; `projectWeedSeedbank` | yes |
| `decayHerbicideCarryover` | `agronomy.ts:1525`; `observe-alerts.ts:4688` (projection read) | yes |
| `projectWeedSeedbank` | `observe-alerts.ts:2876`, `observability.ts:497`, `observe-views.ts:5512` | no (advisory) |
| `projectResistanceTrajectory` | `observability.ts:3036` | no (advisory) |
| `fieldMoaResistance` | `agronomy.ts:1748,2267`, `observe-alerts.ts:2900,4768`, `observe-views.ts:4762,5474`, `registry-work-orders.ts:2462`, `field-work-resistance.ts:32`, `invariants.ts:763` | yes (gate + quality) |
| `weedManagementAlerts` | `observe-views.ts:7639` | no (observation) |
| `carryoverPlantBackMet` | `field-work.ts:308` | yes (plant gate) |
| `pestTreatmentChargeCents` | `agronomy.ts:850`, `registry-work-orders.ts:2377` | yes |

## Tool surface (loaded from current registry, not a test)

Loaded via `providerVisibleTools()` / `findTool()` (533 visible tools):

| Tool | Domain | Phase | Registered | Notes |
|---|---|---|---|---|
| `start_work_order` | scheduler | M/A/E | yes | `operation`, `tool` admitted; untyped in schema |
| `activate_work_order` | scheduler | M/A/E | yes | weed gate inside handler |
| `scout_field` | field_work | `*` | yes | ladder + resistance readout |
| `spray_field` | field_work | M/A/E | yes | chemical rung |
| `get_field_status` | observe | `*` | yes | `weedRisk` |
| `get_spray_stop_status` | observe | `*` | yes | advisory `resistanceTrajectory` |
| `manage_sprayer` | field_work | M/A/E | yes | cleanout / residue |
| `get_crop_guide` | observe | `*` | yes | no carryover field (WR-06) |
| `manage_work_windows` | observe | M/A/E | yes | recovery hint |

## Code / error codes verified present

`HOE_NON_ROW_CROP`, `WEED_TOO_LARGE_FOR_MECHANICAL`, `ROW_SPACING_MISMATCH`, `CANOPY_CLOSED`,
`WEED_PRESSURE_BELOW_THRESHOLD`, `RESISTANCE_LIMIT`, `DUPLICATE_SPRAY`, `LABEL_RATE_EXCEEDED`,
`LABEL_VIOLATION`, `INSUFFICIENT_FUNDS`, `ENABLING_TOOL_REQUIRED`, `SCOUT_REQUIRED`,
`WEED_SEEDBANK_HIGH`, `WEED_RESISTANCE_BUILDING`, `WEED_RESISTANCE_LIMIT`,
`HERBICIDE_CARRYOVER_HIGH` (`src/farmbench/tools/tool-codes.ts`).

## Documents read (design first)

`lat.md/crops.md`, `lat.md/precision-agronomy.md`, `lat.md/compliance-trade.md`,
`lat.md/enterprise-economics.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`,
`lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`,
`lat.md/tools.md`, `lat.md/crop-operations.md`, `lat.md/scheduler.md`, `lat.md/invariants.md`,
`lat.md/spatial-realism.md`, `lat.md/spatial-internals.md`, `lat.md/state-model.md`,
`lat.md/environmental-systems.md`, plus root `README.md` and `CHANGELOG.md`.
(`lat.md/tests/**` and `lat.md/.cache/**` excluded.)

## Committed-artifact evidence (read, not executed)

- `tests/unit/biofixes-weeds.test.ts` — resistance increments, prior-season ordering, row-hoe
  pricing at the hoe tier, carryover decay, profile authority.
- `tests/unit/entity-readiness/equipment-mechanical-weeder.test.ts` — mechanical relief of
  spray resistance (`MW-25-13`), clean-field refusal (`MW-25-14`), weeder fleet capacity.
- `tests/unit/entity-readiness/equipment-row-hoe.test.ts`, `tests/pest-weed-gates.test.ts`,
  `tests/unit/w2-spray.test.ts`, `tests/unit/engine/soil.test.ts`, `tests/unit/engine/pests.test.ts`.

These are dated evidence that the helpers were exercised when committed; they are not proof the
current tree behaves identically at runtime.

## Not verified (requires a fixed-seed dispatcher probe, not authorized)

1. That a 365-day run reaches terminal state without harness faults with a weed-only program.
2. That the second-season seedbank/carryover/resistance difference survives a full rollover in a
   live run.
3. Any realized profit/NAV reconciliation from weed passes.

---

## Post-implementation verification (2026-01-02)

The findings were implemented on 2026-01-02; the checks below were run on that tree.
No 365-day dispatcher sweep was run (still not authorized).

### Commands run

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/weeds-weed-resistance.test.ts` | **20 pass / 0 fail** (new regression suite for WR-01..WR-11) |
| `bun test tests/unit/engine/field-risk-projection.test.ts tests/unit/w2-spray.test.ts` | field-risk 2 pass; w2-spray 5 pass / 2 fail (unrelated: ledger order-tag and drift deposition — see below) |
| `bun test tests/unit/engine/treatment-cost-authority.test.ts` | **7 pass / 0 fail** |
| `bunx lat check` | 335 pre-existing errors repo-wide from concurrent work; none in the two touched `lat.md` files introduced by this change (only pre-existing `compliance-trade.md:13,15,101` broken links) |

### Shared-tree blockers observed (not caused by this change)

- `tests/pest-weed-gates.test.ts`, `tests/unit/final-bio-weeds.test.ts`,
  `tests/unit/agent-readiness-v6-weed-program-farmer.test.ts` fail to load with
  `ReferenceError: Cannot access 'observeToolEntries' before initialization` in
  `src/farmbench/tools/registry.ts:136` (module cycle from concurrent edits in `tools/`).
  Re-running once did not clear it. The same assertions were re-verified through
  `tests/unit/entity-readiness/weeds-weed-resistance.test.ts`, which imports
  `runner/dispatcher.ts` first to avoid the cycle.
- `tests/unit/w2-spray.test.ts` has two failures that this change did not introduce:
  `weed completion charges the published tool ladder once` (a manual `postLedgerEntry`
  has no `orderIds` tag) and `a ticket buffer widens the setback and cuts deposition`
  (`driftDepositionFactor` returns 0). Both are outside the report scope.
- `tests/unit/entity-readiness/weeds-herbicide-carryover.test.ts` fails on
  `INVARIANT_VIOLATION` (`field F-001 has an invalid crop stand`) from its own minimal
  synthetic cropStand; unrelated to this report.

### What the new regression suite proves

- WR-02: `RESISTANCE_LIMIT` returns `enablingTool: 'start_work_order'` with
  `enablingTools: ['start_work_order','activate_work_order']`; two completed mechanical
  weed passes drop the peak below `RESISTANCE_SPRAY_GATE` and reopen the spray gate; a
  rotated mode with no resistance clears the per-mode gate; scout advice names both
  rotation and mechanical relief.
- WR-01: `get_spray_stop_status` returns `resistanceTrajectoryBasis: 'advisory-projection'`
  and `settlementInput: false`, returns different first-season projections for sprayed
  vs fresh fields, leaves state unchanged, and no settlement module references
  `projectResistanceTrajectory`.
- WR-03: `buildObservation().fields[*].fieldRisk.mechanicalResistance` is absent on a
  fresh field and, on a stamped field, publishes the factor plus the matching efficacy
  haircut `1 - factor * WEED_RESISTANCE_EFFICACY_SHARE`.
- WR-04: `fieldRisk.resistanceRisk.trip` is true at 0.9 and false at 0.8.
- WR-05: a catalog `weedLadder` override reaches `scout_field` (`weedLadderSource: 'catalog'`,
  overridden weeder price 100).
- WR-06: the carryover alert names `get_field_status`, whose response contains
  `herbicideCarryoverBand`, `herbicidePlantBackDays` and `herbicideDaysToSafe`.
- WR-07: an unfunded weeder booking returns `INSUFFICIENT_FUNDS` with
  `enablingTool: 'borrow_operating_line'` and leaves state untouched; a funded one books.
- WR-09: every `weedLadder` row carries `labourHoursBasis: 'advisory'` and the readout
  names machine capacity as the scheduling authority.
- WR-10: `assertFieldChemicalState` rejects out-of-range `zoneSpray[*].resistanceByMoa`
  and accepts a clean zone.
- WR-11: corn herbicide ladder row shows the waterhemp profile cost (1,800,
  `costCentsPerAcreBasis: 'weed-profile'`), weeder/hoe stay 800/1,400, and a crop with
  no weed profile falls back to 2,800 (`ladder-constants`).
