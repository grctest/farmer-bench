# Findings and fixes — tile drainage system

Re-derived from current source on 2026-12-29 for
`prompts/plan-prompt/water-06-tile-drainage-system.md`. Evidence class:
`source-verified` for every finding below. No runtime probe was performed.

Prior-audit IDs are cited only for traceability. See the end of this file for
which previously open items are resolved in current source.

## F-01 — Caller-selectable tile design at a fixed price (High)

- **Where**: `src/farmbench/tools/registry/field-work.ts:1503-1589`
  (`install_tile`), `src/farmbench/engine/tile-drainage.ts:210-222`
  (`tileInstallationCostCents`).
- **What**: the handler accepts and validates `spacingM` (5..60), `depthM`
  (0.3..3) and `drainageCoefficientMmPerDay` (1..50) and passes the resulting
  `TileSystem` to `installTile` and `tileInstallationCostCents`. The cost is
  always `round(acres × system.installCostCentsPerAcre)` with
  `installCostCentsPerAcre` fixed at 95,000; no other term (blowout probability,
  maintenance, repair) reads the design. A rational agent therefore picks
  `drainageCoefficientMmPerDay: 50` at the same price as the published 12,
  obtaining up to 4.17× the effective drainage (and the yield/trafficability
  relief that depends on it) for identical money.
- **Fix**: price the design — e.g. scale `tileInstallationCostCents` with
  `drainageCoefficientMmPerDay` (and spacing/depth) from published rate
  coefficients, and include the resulting cost in `get_field_status` preview —
  or restrict the public override to `DEFAULT_TILE_SYSTEM` and reject other
  values. Add the chosen design to the install ledger memo.
- **Positive regression**: installing with `drainageCoefficientMmPerDay: 50`
  costs strictly more than installing the 12 mm/day default; installing the
  default still costs exactly `acres × 95,000`.
- **Negative regression**: passing `spacingM: 4` (below band) returns
  `VALIDATION_ERROR` and posts nothing; passing a board price argument cannot
  change `installCostCentsPerAcre`.

## F-02 — Annual tile condition decay is cancelled by the day-1 upkeep credit (Medium)

- **Where**: `src/farmbench/engine/automation.ts:357-398`
  (`advanceDrainageNight`), `src/farmbench/engine/tile-drainage.ts:752-771`
  (`decayTileCondition`), `tile-drainage.ts:941-943`.
- **What**: on day 1 `drainageNightEffects` is called with `years: 1`, so
  `decayed.tileCondition = max(0.35, condition − 0.015)`. The same function then
  computes `upkeep(condition) = min(1, condition + TILE_CONDITION_DECAY_PER_YEAR)`
  and writes that back. The net change is exactly zero (or a 0.015 rise if the
  floor clamped), so `tileCondition` never falls below its install value; the
  documented 0.35 floor is unreachable and an aged grid drains exactly as well
  as a new one. Only `applyTileBlowout` (×0.6, repaired to ≥0.9) changes
  condition.
- **Fix**: keep the annual maintenance charge but do not credit the same decay
  back (or make the upkeep conditional on an explicit paid inspection / chosen
  maintenance action). If maintenance is meant to fully offset wear, remove the
  decay call and the floor claim rather than keeping a no-op.
- **Positive regression**: after three crop years of Night passes a tiled,
  unblown field's `tileCondition` is strictly below its install-year value and
  `effectiveDrainageCoefficientMmPerDay` falls with it.
- **Negative regression**: condition never exceeds 1 and never falls below 0.35;
  an uninstalled field's condition is untouched.

## F-03 — Controlled-outlet retention is sign-inverted in tile drainage (Medium)

- **Where**: `src/farmbench/engine/tile-drainage.ts:302-330`
  (`tileDrainageForSoilWater`), `src/farmbench/engine/soil.ts:540-550`
  (`updateSoilWithFlux`), `src/farmbench/engine/water-operations.ts:825-855`
  (`controlledDrainageRetention`).
- **What**: `excessMm = max(0, waterMm − fieldCapacityMm × (1 − retention))`.
  With retention 0.35..0.6 this lowers the threshold, so a controlled outlet
  requests tile drainage even when the soil is below field capacity, draining
  the profile in dry periods. This contradicts "controlled drainage holds water
  in dry periods" (`lat.md/land-water.md#Drainage`) and the
  `(1 − retention)` factor used to reduce gravity drainage in
  `updateSoilWithFlux`. Meanwhile `effectiveDrainageCoefficientMmPerDay` applies
  `(1 − retention)` to the coefficient, so the same factor is used in opposite
  directions in two places.
- **Fix**: compute `excessMm = max(0, waterMm − fieldCapacityMm) × (1 − retention)`
  (or raise the threshold by retention) so retention reduces, never increases,
  drainage.
- **Positive regression**: at the same soil water below field capacity, a
  controlled-outlet field drains no more than the same field with a free outlet.
- **Negative regression**: at water above field capacity the controlled outlet
  still drains no more than the free outlet; with retention 0 the two are equal.

## F-04 — Tile inspection stamps are write-only dead state (Medium)

- **Where**: `src/farmbench/engine/tile-drainage.ts:75-76`
  (`lastTileInspectionDay`/`lastTileInspectionYear`),
  `src/farmbench/engine/crop-interventions.ts:195-218`
  (`applyTileRepairCompletion`), `src/farmbench/tools/registry/infrastructure.ts:1154-1246`
  (`repair_tile`).
- **What**: the fields can only be written by `applyTileRepairCompletion`, which
  is reachable only from a `repair_tile` work order. No code creates such a
  work order (only type/read sites exist), and the live `repair_tile` tool does
  not stamp them. No reader exists anywhere under `src/`. So the inspection
  record advertised by the interface is never written or shown.
- **Fix**: have `repair_tile` stamp `lastTileInspectionDay`/`lastTileInspectionYear`
  from `state.clock`; expose them on `get_drainage_status`; add an affordable
  `inspect_tile` path (or `manage_water_ops` action) that also refreshes the
  stamps and can gate a future condition restoration.
- **Positive regression**: after `repair_tile`, `get_drainage_status` shows the
  current day/year as the last inspection and the state invariant accepts it.
- **Negative regression**: an unrelated ownership action leaves the stamps
  unchanged; a second `repair_tile` on a healthy run returns `NO_BLOWOUT` and
  posts nothing.

## F-05 — Annual drainage maintenance posts with no cash guard (Medium)

- **Where**: `src/farmbench/engine/automation.ts:402-438`
  (`advanceDrainageNight`).
- **What**: on day 1 the handler posts debit `utilities` / credit `cash` for the
  full `annualMaintenanceCents` regardless of `state.finance.cashCents`. A
  low-cash farm is pushed negative with no `uncovered` record and no enabling
  tool. Other Night obligations route through the uncovered-obligation path
  (`finance/obligations-night.ts#postUncoveredObligation`). `install_tile` and
  `repair_tile` both check cash first, so this is the one tile charge without a
  guard.
- **Fix**: cap the debit at available cash and record the shortfall as an
  uncovered obligation (or post the maintenance as an obligation that can be
  paid by `pay_obligation`), mirroring `postUncoveredObligation`.
- **Positive regression**: with `cashCents` below the maintenance amount, the
  Night pass posts a positive covered amount and a shortfall record instead of
  silently driving cash arbitrarily negative.
- **Negative regression**: with sufficient cash the full amount posts exactly
  once on day 1 and the ledger nets to `cashCents = accountBalanceCents(ledger,'cash')`.

## F-06 — Blowout readout omits tile age (Low)

- **Where**: `src/farmbench/tools/registry/infrastructure.ts:1114-1131`
  (`get_drainage_status`), `src/farmbench/engine/agronomy-field-weather.ts:69-96`
  (`blowoutProbabilityForField`), `src/farmbench/engine/tile-drainage.ts:559-610`.
- **What**: the nightly roll passes `yearIndex` through
  `blowoutProbabilityForField`, so `yearsSinceInstall` (up to a 0.35 penalty)
  is priced. `get_drainage_status` calls `stormTileBlowoutProbability` directly
  without `yearsSinceInstall`, and `get_drainage_risk` uses the non-storm
  `tileBlowoutProbability` — so the read-outs and the actual roll disagree on
  both age and storm basis.
- **Fix**: in `get_drainage_status` compute
  `yearsSinceInstall = clock.yearIndex − (drainage.installYearIndex ?? clock.yearIndex)`
  and pass it; use one shared `blowoutProbabilityForField({storm: ...})` helper
  for every read so the basis is annotated.
- **Positive regression**: two otherwise identical fields with different
  `installYearIndex` report different probabilities, the older higher.
- **Negative regression**: an uninstalled field reports 0.

## F-07 — Winterisation dueCount includes dryland fields (Low)

- **Where**: `src/farmbench/engine/observe-views.ts:4230-4244`
  (`fieldDecisionProjection`), compare `src/farmbench/engine/observe-alerts.ts:1512-1524`.
- **What**: `dueCount` is computed by filtering `state.fields` for
  `winterisationStatus(...).overdue`, without the `hasIrrigationSystem` predicate
  used by the alert. Every dryland field therefore counts as due after day 280.
- **Fix**: wrap the filter in `hasIrrigationSystem({...})`, the same predicate
  used by the alert and by the water tools.
- **Positive regression**: a farm with no irrigation systems reports
  `winterisation.dueCount === 0` after day 280.
- **Negative regression**: a farm with one overdue irrigated field reports 1.

## F-08 — Generic rejection codes for second install and unknown field (Low)

- **Where**: `src/farmbench/tools/registry/field-work.ts:1436-1460`
  (`install_tile`), `src/farmbench/tools/tool-codes.ts:590` (`ALREADY_INSTALLED`).
- **What**: a second `install_tile` returns `VALIDATION_ERROR` with a reason
  string rather than the registered `ALREADY_INSTALLED`; an unknown fieldId
  returns `VALIDATION_ERROR` rather than `UNKNOWN_FIELD`. The state is safe
  (no mutation, no double grid) but the code is not machine-distinguishable and
  lacks an `enablingTool` hint pointing at `get_drainage_status`.
- **Fix**: return `ALREADY_INSTALLED` with `enablingTool: 'get_drainage_status'`
  and `UNKNOWN_FIELD` for an unknown field, matching the rest of the registry.
- **Positive regression**: second install returns `ALREADY_INSTALLED`; unknown
  id returns `UNKNOWN_FIELD`.
- **Negative regression**: first install still returns `OK` and posts once.

## F-09 — Unreachable `UNKNOWN_ID` branch in `get_drainage_status` (Low)

- **Where**: `src/farmbench/tools/registry/infrastructure.ts:1064-1082`.
- **What**: the handler first returns `NOT_FOUND` for an unknown `fieldId`, then
  checks `drainageFields.length === 0` and returns `UNKNOWN_ID`; the second
  branch is unreachable. Two codes for the same condition across one handler.
- **Fix**: keep one branch (`UNKNOWN_ID` with `enablingTool: 'get_fields'`,
  matching `readField` in `observability.ts`) and delete the duplicate.
- **Positive regression**: unknown `fieldId` returns `UNKNOWN_ID` with enabling
  tool.
- **Negative regression**: a valid `fieldId` returns `OK` with one row.

## Prior-audit status in current source

- **TD-01 (tile capital absent from NAV)** — resolved.
  `fieldTileValueCents` (`scoring.ts:823-845`) is summed into `structures`
  (`scoring.ts:883-895`) and applied through the structures haircut.
- **TD-02 (winterisation alert on dryland fields)** — alert resolved
  (`observe-alerts.ts:1512`); the `dueCount` part remains open as F-07.
- **TD-03 (`lastTileInspectionDay`/`Year` have no reader/inspection)** — open as
  F-04.
- **TD-04 (annual maintenance posts with no cash guard)** — open as F-05.
- **TD-05 (`install_tile` ignores its design arguments)** — resolved in current
  source. `install_tile` reads `spacingM`, `depthM`,
  `drainageCoefficientMmPerDay` (`field-work.ts:1503-1565`), the schema exposes
  them (`input-schema-fallbacks.json → tools.install_tile`), and
  `validateTileSystem` rejects out-of-band values. The real defect is the
  opposite: design is over-configurable at a fixed price (F-01).
- **Blowout risk from slope/cover** — resolved:
  `blowoutProbabilityForField` (`agronomy-field-weather.ts:69-96`) uses
  `slopePctForField` and `tileCondition`; cover is not used in the blowout
  probability itself but the named helpers exist.
- **Setback distances from features** — resolved:
  `fieldSetbackDistancesFromFeatures` / `withFieldSetbacks`.
- **Drainage decay, maintenance, ponding, trafficability written at Night** —
  present, with F-02's net-zero caveat.
- **Flood trafficability** — `majorFloodTrafficabilityDays` exists
  (`calibrated-weather.ts:484`).

## Implementation status (2026-01-02)

Implemented in the shared engine tree on 2026-01-02. All nine findings are now
implemented and verified: one consolidated regression suite covers every
finding (positive and negative scenarios), and the existing drainage suites
still pass. Work started from an already-partially-remediated tree (F-01, F-02,
F-03, F-05, F-06 and F-07 were already fixed by earlier shared-tree passes and
are re-verified here); this pass closed F-04, F-08 and F-09.

| ID | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| F-01 | High | Implemented and verified | `src/farmbench/engine/tile-drainage.ts#tileInstallRateCentsPerAcre`, `#tileInstallationCostCents` price the design from `drainageCoefficientMmPerDay`; `src/farmbench/tools/registry/field-work.ts#install_tile` rejects out-of-band designs (`VALIDATION_ERROR`, no posting) and ignores a caller `installCostCentsPerAcre`. | `tests/unit/entity-readiness/water-tile-drainage-system.test.ts` → `F-01 ...` (2 tests): 50 mm/day costs strictly more than the 12 mm/day default; default = `round(acres × 95,000)`; spacing 4 → `VALIDATION_ERROR` with no ledger posting; forcing `installCostCentsPerAcre: 1` cannot change the price. Also `tests/unit/engine/tile-drainage-v6-remediation.test.ts` `TD-04`. |
| F-02 | Medium | Implemented and verified | `src/farmbench/engine/automation.ts#advanceDrainageNight` no longer credits an upkeep add-back after `decayTileCondition`; `src/farmbench/engine/tile-drainage.ts#decayTileCondition` floor 0.35 persists. | `...test.ts` → `F-02 ...` (2 tests): a day-1 Night pass lowers `tileCondition` and the effective coefficient; condition stays in `[0.35, 1]` across 4 years and an undrained field is untouched. Also `tests/unit/engine/storm-tile-blowout-readiness.test.ts` "day-1 upkeep no longer cancels annual tile-condition decay". |
| F-03 | Medium | Implemented and verified | `src/farmbench/engine/tile-drainage.ts#tileDrainageForSoilWater` keeps the field-capacity threshold and reduces the drainable share with retention. | `...test.ts` → `F-03 ...` (2 tests): below field capacity controlled drains 0 = free; above capacity controlled < free; retention 0 matches free. Also `tests/unit/engine/controlled-drainage-outlet-readiness.test.ts`. |
| F-04 | Medium | Implemented and verified | `src/farmbench/engine/tile-drainage.ts#recordTileInspection` (new) stamps `lastTileInspectionDay`/`lastTileInspectionYear` with a bounded-integer check; `src/farmbench/tools/registry/infrastructure.ts#repair_tile` stamps on repair and echoes the stamps; `get_drainage_status` exposes both fields (null for uninstalled fields); `src/farmbench/tools/registry/water-operations.ts` adds `manage_water_ops action=inspect` (free walk) which stamps the record and reports condition/blowout/effective capacity. | `...test.ts` → `F-04 ...` (2 tests): `repair_tile` stamps the current day/year, `get_drainage_status` shows them, `assertStateInvariants` accepts the state, a repeated repair returns `NO_BLOWOUT` and posts nothing; `action=inspect` stamps without changing condition and an unrelated `outlet` action leaves the stamps unchanged. |
| F-05 | Medium | Implemented and verified | `src/farmbench/engine/automation.ts#advanceDrainageNight` settles the day-1 maintenance through `payOrAccrue` (`onceKey` per crop year), so a cash-short farm books the shortfall to `accounts_payable` instead of negative cash. | `...test.ts` → `F-05 ...` (2 tests): with 100¢ cash the debit is capped and `accounts_payable` > 0; with enough cash exactly one `Drainage annual maintenance` posting and `finance.cashCents === accountBalanceCents(ledger, 'cash')`. |
| F-06 | Low | Implemented and verified | `src/farmbench/tools/registry/infrastructure.ts#get_drainage_status` uses `nightlyBlowoutRisk` for the storm readout and `blowoutProbabilityForField(..., yearIndex)` for `seasonalBlowoutProbability`, so tile age (`yearsSinceInstall`) prices every read the same as the Night roll. | `...test.ts` → `F-06 ...` (2 tests): an older `installYearIndex` reports a higher `seasonalBlowoutProbability`; an uninstalled field reports 0. Also `tests/unit/engine/storm-tile-blowout-readiness.test.ts` "risk reads agree with the nightly roll". |
| F-07 | Low | Implemented and verified | `src/farmbench/engine/observe-views.ts#fieldDecisionProjection` wraps the overdue winterisation filter in `hasIrrigationSystem`, matching the alert predicate. | `...test.ts` → `F-07 ...`: a dryland parcel (`river_bottom_80`) reports `dueCount === 0` after day 280, adding a well right reports `1`. The stale `tests/unit/water-fixes-winterisation.test.ts` dueCount case was updated to use a genuinely dryland parcel (a `home_yard` field is classified as irrigated by `hasIrrigationSystem`). |
| F-08 | Low | Implemented and verified | `src/farmbench/tools/registry/field-work.ts#install_tile` returns `UNKNOWN_FIELD` (already present) and `ALREADY_INSTALLED` with `enablingTool: 'get_drainage_status'` and `enablingArgs` for a second install, posting nothing. | `...test.ts` → `F-08 ...`: first install `OK` posts once; second install `ALREADY_INSTALLED` with enabling tool and no new posting; unknown field `UNKNOWN_FIELD`. |
| F-09 | Low | Implemented and verified | `src/farmbench/tools/registry/infrastructure.ts#get_drainage_status` drops the duplicate `NOT_FOUND` branch so the single `UNKNOWN_ID` branch (with `enablingTool: 'get_fields'`) is reachable. | `...test.ts` → `F-09 ...`: unknown fieldId returns `UNKNOWN_ID` with `enablingTool: 'get_fields'`; a valid field returns `OK` with one row. Updated `tests/unit/engine/drainage-status-unknown.test.ts` for the now-reachable raw `UNKNOWN_ID` (canonicalised to `NOT_FOUND` by the dispatcher envelope). |

### Intentional behaviour changes

- **Tile inspection is no longer dead state (F-04).** `repair_tile` stamps
  `lastTileInspectionDay`/`lastTileInspectionYear`; `get_drainage_status`
  publishes them (null until an inspection/repair); a new free
  `manage_water_ops action=inspect` refreshes the stamp without altering
  condition. `repair_tile` and `get_drainage_status` therefore expose new
  fields, and `manage_water_ops` gains an `inspect` action in its closed schema.
- **Second tile install now returns `ALREADY_INSTALLED` (F-08)** instead of a
  generic `VALIDATION_ERROR`; the state and ledger outcome are unchanged.
- **`get_drainage_status` unknown field returns `UNKNOWN_ID` (F-09)** instead of
  an earlier `NOT_FOUND`; the dispatcher envelope still canonicalises it to
  `NOT_FOUND` for agents.

### Stale committed reference artifact (not regenerated)

- `docs/reference/tools/water-4.json` still lists the older `manage_water_ops`
  description and action enum (it omits `inspect`). Per the task rules no
  reference regeneration (`bun run docs:tools` / `api:manifest`) was run. The
  registry-drift test checks tool counts/coverage rather than the action enum,
  so it is unaffected; regenerate the reference in a follow-up sweep to restore
  documentation parity.

### Environment / shared-tree notes

- `tests/unit/water-fixes-winterisation.test.ts` retains 2 pre-existing failures
  ("winterise defaults its target..." and "servicePivot refuses a dryland
  field even with a home_yard parcel feature") caused by state setups that
  delete the catalog-required `home_yard` feature and trip the land invariant.
  They are unrelated to this report's fixes.
- `tests/unit/engine/water-operations.test.ts` retains 1 pre-existing failure
  ("pivot service raises uniformity to the maintained band at a price"), also
  unrelated.
