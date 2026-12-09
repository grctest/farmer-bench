# Findings and fixes - manure management plan (MMP)

Fixed evidence setup: seed 42, current ruleset, "standard diversified farm",
365 days. Runtime **not re-probed**. Every finding below is **source-verified**.

Summary: 1 Critical, 0 High, 2 Medium, 2 Low (original; final counts in the Enhancement pass summary).

---

## MP-01 - MMP filing can violate the plan invariant and fault the harness

- Severity: Critical
- Evidence: source-verified
- Symbols: `tools/registry/compliance.ts:174` (`animalUnitCapacity: status.animalUnitCapacity`), `engine/manure-management.ts:246-258` (`mmpRequired` uses `effectiveAnimalUnits`), `engine/state/manure-invariants.ts` (`!mmpApplicable(filing.animalUnitCapacity)`).
- Re-verified: `tools/registry/compliance.ts:174`; `engine/manure-management.ts:257-258`;
  `engine/state/manure-invariants.ts:214-215,225` - the invariant still throws
  `TypeError: manure management plan filing is invalid` for a filing at or below 500 AU
  (source-verified). The fee is posted at `registry/compliance.ts:192-199` before the invariant
  runs.
- Why it matters: a farm made MMP-applicable by its herd while design capacity is <= 500 AU (e.g. 400 AU starting facilities and no storage) writes a filing whose `animalUnitCapacity` is <= 500. The next invariant pass throws `TypeError: manure management plan filing is invalid` after the fee was posted - a harness fault, not a gameplay rejection.
- Exact fix: persist `status.effectiveAnimalUnits` on the filing, or relax the invariant to accept any positive capacity and validate `mmpApplicable` against the persisted effective AU; use the same authority in `sweepMmpDeadlines` (`compliance.ts:653-655,714-716`).
- Positive regression: herd raises effective AU above 500 with design capacity 400; `file_report report_type=mmp` succeeds and invariants pass.
- Negative regression: a filing with `animalUnitCapacity` 0 is still rejected.

## MP-02 - Construction-review notice points at `file_report`, which silently no-ops

- Severity: Medium
- Evidence: source-verified
- Symbols: `engine/observe-alerts.ts:3360-3361`; `tools/registry/compliance.ts:499-598`; real writer `tools/registry/finance-filings.ts:32-76` (`record_construction_review`).
- Re-verified: `observe-alerts.ts:3360-3361` still maps both codes to `file_report`; no
  `report_type` branch handles construction review (`registry/compliance.ts:485-493`) and the
  fallthrough returns `OK` with `penaltyCents: 0` (`:574-598`); the writer is
  `finance-filings.ts:32-76` (source-verified).
- Why it matters: `CONSTRUCTION_REVIEW_REQUIRED/OVERDUE` advertise `file_report`, but no `report_type` maps to construction review; `file_report` falls through to `penalty === 0` and returns `OK` without changing state, while the 25,000 ¢ penalty remains armed.
- Exact fix: point the notice at `record_construction_review`, or add a `construction_review` branch to `file_report` that calls `recordConstructionReview`.
- Positive regression: after `record_construction_review yearIndex=<current>`, the Night check posts no penalty.
- Negative regression: a notice code with no registered enabling tool resolves to `undefined` rather than a silently successful wrong tool.

## MP-03 - Overdue alert clears after the penalty while the fee is still unpaid

- Severity: Medium
- Evidence: source-verified
- Symbols: `engine/manure-storage.ts:1270-1283`, `engine/compliance.ts:649-713`, `engine/manure-storage.ts:1296-1301`.
- Re-verified: the skip is `applications.includes(MMP_PENALTY_PREFIX + dueYear)` at
  `manure-storage.ts:1277`; `mmpOverduePenaltyCents` `:1296-1301` has no caller; `sweepMmpDeadlines`
  stamps `mmp_penalized:<year>` after posting (`compliance.ts:649-713`) (source-verified). Related:
  the cadence view prices the penalty from the latest filing capacity (`manure-storage.ts:1252-1266`)
  while `get_mmp_status` quotes the fee from effective AU (`manure-management.ts:261-263`).
- Why it matters: `mmpCadenceView` skips a year once `mmp_penalized:<year>` is recorded, so `manure:mmp_overdue` disappears even though the annual update is unpaid; `mmpOverduePenaltyCents` is an uncalled wrapper.
- Exact fix: distinguish `penalized` from `paid` in `mmpCadenceView` and keep the alert while `lastAnnualFeePaidYearIndex` is behind; delete or wire `mmpOverduePenaltyCents`.
- Positive regression: after the Night penalty the alert remains with a "penalized, still unpaid" message and the `file_report` tool.
- Negative regression: once the annual update is filed, the alert clears.

## MP-04 - Five-year retention window and record caps are hardcoded

- Severity: Low
- Evidence: source-verified
- Symbols: `engine/manure-management.ts:28`; `tools/registry/compliance.ts:148-154`; `engine/state/manure-invariants.ts`.
- Correction: the caps are not separate literals in the handler and the invariant.
  `MAX_MANURE_FACILITIES`/`MAX_COMPOST_WINDROWS`/`MAX_MANURE_HAULS` are exported once
  (`engine/manure-storage.ts:110-112`) and imported by both the handlers (`:363-365,775,876`) and
  the invariants (`manure-invariants.ts:4-10,344-347`; `invariants-extra.ts:56-58,1160-1167`).
  `MMP_RECORD_RETENTION_YEARS` is likewise one constant (`manure-management.ts:28`) used by the
  handler (`registry/compliance.ts:148-154`) and the invariant (`manure-invariants.ts:221-222`).
  The remaining defect is that these are compile-time constants, not ruleset-backed config, so
  no per-run tuning is possible.
- Why it matters: the retention window and the facility/windrow/haul caps are compile-time module constants (shared by the handler and the invariant), not ruleset-backed config, so none can be tuned per run.
- Exact fix: source the retention and caps from one ruleset-backed config consumed by handler and invariant.
- Positive regression: changing the configured retention updates both the filing stamp and the invariant.
- Negative regression: a filing whose stamp disagrees with the configured window still fails validation.

## MP-05 - Prompt premise: the MMP is not a `MANURE_STORAGE_KINDS` entry

- Severity: Low
- Evidence: source-verified
- Symbols: `engine/manure-storage.ts:89-93`; `engine/manure-application.ts:37-66`; `engine/waste-system.ts:758-810`.
- Why it matters: the prompt asserts the storage/profile/duty tables "load `manure management plan`"; none does. The MMP is a compliance duty keyed to animal units, and `MANURE_PROFILE_BANDS`/`WASTE_DUTY_REGULATIONS` are species- and duty-keyed.
- Exact fix: correct the design text to describe the MMP as an AU-keyed compliance duty sourced from `manureManagementStatus`.
- Positive regression: documentation matches the AU-keyed model.
- Negative regression: link validation still resolves the cited symbols.

## New findings (enhancement pass)

## NEW-01 - Construction-review duty and fee use different AU authorities, and the duty needs a prior filing

- Severity: Medium
- Evidence: source-verified
- Symbols: `tools/registry/compliance.ts:131-133` (the initial fee includes `status.constructionPermitFeeQuoteCents`), `engine/manure-management.ts:257-258,319-320` (the quote uses `effectiveAnimalUnits`), `engine/compliance.ts:714-716` (the Night review check uses the persisted filing capacity), `engine/compliance.ts:636-643` (the sweep returns unless an MMP was filed).
- Why it matters: a farm whose herd lifts effective AU to 1,000 or more while design capacity stays below pays the 25,000c construction-permit fee at filing, but the review notice and penalty are keyed to the design capacity stored on the filing and never arm. Structurally, a 1,000+ AU confinement that has not filed an MMP receives no construction-review notice at all. `constructionReviewPassed` also accepts a pass from any year (`engine/compliance.ts:603-611`), so one recorded review suppresses every later year's check.
- Exact fix: derive the construction-review duty from `manureManagementStatus(...).effectiveAnimalUnits` (one authority for fee, notice and penalty), arm the sweep from live AU rather than only from an existing filing, and decide explicitly whether a passed review is per-year or permanent.
- Positive regression: herd-driven effective AU 1,050 with design 400 quotes the permit fee and emits the review notice; recording the review clears it for that year.
- Negative regression: effective AU 999 quotes no permit fee and emits no review notice; a farm below 500 AU sees no review notice.

## Enhancement pass summary

Re-verified against current source; runtime not re-probed.

| ID | Severity | Disposition |
| --- | --- | --- |
| MP-01 | Critical | Confirmed |
| MP-02 | Medium | Confirmed |
| MP-03 | Medium | Confirmed |
| MP-04 | Low | Corrected (caps/retention are shared constants, not duplicated literals; still not ruleset-configurable) |
| MP-05 | Low | Confirmed |
| NEW-01 | Medium | New (construction-review fee/duty authority mismatch and filing gate) |

Final counts: 1 Critical, 0 High, 3 Medium, 2 Low - 4 confirmed, 1 corrected, 0 invalidated, 1 new.

Cross-report note: MP-01 is the same invariant fault as `PIT-01` and `LAG-01`; NEW-01 shares MP-01's capacity authority. The 5-year retention/cap note is shared with the other manure reports' MP-04-style notes.

Fix assessment: MP-01 is valid but incomplete - align the construction-permit quote with the persisted capacity as well (NEW-01). MP-02 and MP-03 are valid as written. MP-04 is a valid direction; today only one shared constant needs to move. MP-05 is documentation-only. NEW-01's fix is as proposed.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-MMP-AU` - MMP filing records effective AU; handler RangeErrors become envelopes. Source: `tools/registry/compliance.ts; engine/manure-management.ts; engine/state/manure-invariants.ts`. Test: `tests/unit/engine/enh-mmp-capacity.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
