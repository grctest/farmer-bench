# Findings and fixes - tile drainage system

Ranked Critical / High / Medium / Low. Fixed setup: seed 42, current ruleset,
"standard diversified farm", 365 days. All findings source-verified; none
runtime-probed.

## TD-01 - Installed tile capital is missing from NAV

- **Severity:** Medium
- **Evidence class:** source-verified
- **Symbols:** `install_tile` `src/farmbench/tools/registry/field-work.ts:1463-1482`;
  `repair_tile` `src/farmbench/tools/registry/infrastructure.ts:1020-1080`;
  `computeDetailedNav` `src/farmbench/engine/scoring.ts:818-874`, `:926`.
- **Why it matters:** the install debits the `structures` ledger account, but
  the NAV structures bucket iterates `state.structures` only. `field.drainage`
  is never priced (no `tile`/`drainage` reference in `scoring*.ts`), so the full
  95,000 c/acre plus repairs disappears from the score while the asset keeps
  working for years. This fails the "scoring includes the relevant assets"
  gate.
- **Exact fix:** add a `tileDrainageNavValueCents(state)` helper next to
  `infrastructureAssetNavValueCents` (`scoring-nav-helpers.ts:35-48`) pricing
  `tileInstalled ? acres*installCostCentsPerAcre * (tileCondition ?? 1) *
  effectiveDrainageRatio : 0`, and add it to the structures bucket in
  `computeDetailedNav`. If expensing is intended, post to an expense account
  instead of `structures` and disclose `assetNav: false` in the tool result.
- **Positive regression:** install 10 acres -> NAV drops by cash only, and the
  tile basis appears in the structures bucket breakdown.
- **Negative regression:** blowout halves the coefficient -> tile NAV falls but
  never below zero; repair restores it.

## TD-02 - Winterisation alert fires on dryland fields

- **Severity:** Medium
- **Evidence class:** source-verified
- **Symbols:** `environmentalReadinessAlerts`
  `src/farmbench/engine/observe-alerts.ts:1084`, winterisation block
  `:1190-1210`; `observe-views.ts:2337-2353`; correct filter in
  `src/farmbench/tools/registry/infrastructure.ts:578-590`.
- **Why it matters:** `winterisationStatus` marks every field overdue after
  day 280 without a current-year stamp, including fields with no irrigation
  system. The high-severity alert names `winterise_irrigation`, which then
  rejects with `NO_IRRIGATION_SYSTEM`; the `dueCount` readout is inflated too.
- **Exact fix:** guard both call sites with `hasIrrigationSystem(...)` before
  `winterisationStatus`.
- **Positive regression:** irrigated field past day 280, no stamp -> alert.
- **Negative regression:** dryland field past day 280 -> no alert.

## TD-03 - Tile inspection stamps have no reader and no inspection action

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbols:** `FieldDrainage.lastTileInspectionDay`/`lastTileInspectionYear`
  `src/farmbench/engine/tile-drainage.ts:65-66`; sole writer
  `src/farmbench/engine/crop-interventions.ts:205-217`.
- **Why it matters:** the fields are named for an inspection that no tool
  performs, and nothing reads them - dead persisted state that suggests a
  maintenance clock which does not exist.
- **Exact fix:** add a read (e.g. `get_drainage_status` publishes
  `lastTileInspection`) and an inspection action, or remove the fields.
- **Positive regression:** repair -> stamp published in drainage status.
- **Negative regression:** no repair -> absent, not a fabricated date.

## TD-04 - Annual drainage maintenance posts without a cash guard

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbol:** `advanceDrainageNight` `src/farmbench/engine/automation.ts:345-380`.
- **Why it matters:** the day-1 charge posts unconditionally; unlike other
  Night obligations it has no `postUncoveredObligation` path, so a cash-poor
  farm is silently driven negative and can trip overdraft/lender distress from a
  bill it cannot defer.
- **Exact fix:** use the shared obligation helper (as `leaseRentNight` does) or
  cap the debit and record the uncovered remainder.
- **Positive regression:** sufficient cash -> charged once, notice emitted.
- **Negative regression:** zero cash -> payable recorded, cash unchanged.

## TD-05 - `install_tile` advertises design arguments it ignores

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbols:** `install_tile` `src/farmbench/tools/registry/field-work.ts:1381-1488`;
  `validateTileSystem` `src/farmbench/engine/tile-drainage.ts:95-141`.
- **Why it matters:** the engine validates a whole design band (5-60 m, 0.3-3 m,
  1-50 mm/day) but the tool can only install the fixed 15/1.1/12 default; the
  accepted keys are echoed in `ignoredArgs`. An agent that asks for a deeper,
  closer drain pays the same and gets the default.
- **Exact fix:** either accept and validate caller design keys through
  `validateTileSystem` (pricing may stay fixed), or remove them from the schema
  and reject them explicitly.
- **Positive regression:** `spacingM: 10` -> installed 10 m after validation.
- **Negative regression:** `spacingM: 2` -> explicit range rejection.

## Summary
- Critical: 0
- High: 0
- Medium: 2 (TD-01, TD-02)
- Low: 3 (TD-03, TD-04, TD-05)
