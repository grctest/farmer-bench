# Findings and fixes - manure management plan (MMP)

Fixed evidence setup: seed 42, current ruleset, "standard diversified farm",
365 days. Runtime **not re-probed**. Every finding below is **source-verified**.

Summary: 1 Critical, 0 High, 2 Medium, 2 Low.

---

## MP-01 - MMP filing can violate the plan invariant and fault the harness

- Severity: Critical
- Evidence: source-verified
- Symbols: `tools/registry/compliance.ts:174` (`animalUnitCapacity: status.animalUnitCapacity`), `engine/manure-management.ts:246-258` (`mmpRequired` uses `effectiveAnimalUnits`), `engine/state/manure-invariants.ts` (`!mmpApplicable(filing.animalUnitCapacity)`).
- Why it matters: a farm made MMP-applicable by its herd while design capacity is <= 500 AU (e.g. 400 AU starting facilities and no storage) writes a filing whose `animalUnitCapacity` is <= 500. The next invariant pass throws `TypeError: manure management plan filing is invalid` after the fee was posted - a harness fault, not a gameplay rejection.
- Exact fix: persist `status.effectiveAnimalUnits` on the filing, or relax the invariant to accept any positive capacity and validate `mmpApplicable` against the persisted effective AU; use the same authority in `sweepMmpDeadlines` (`compliance.ts:653-655,714-716`).
- Positive regression: herd raises effective AU above 500 with design capacity 400; `file_report report_type=mmp` succeeds and invariants pass.
- Negative regression: a filing with `animalUnitCapacity` 0 is still rejected.

## MP-02 - Construction-review notice points at `file_report`, which silently no-ops

- Severity: Medium
- Evidence: source-verified
- Symbols: `engine/observe-alerts.ts:3360-3361`; `tools/registry/compliance.ts:499-598`; real writer `tools/registry/finance-filings.ts:32-76` (`record_construction_review`).
- Why it matters: `CONSTRUCTION_REVIEW_REQUIRED/OVERDUE` advertise `file_report`, but no `report_type` maps to construction review; `file_report` falls through to `penalty === 0` and returns `OK` without changing state, while the 25,000 ¢ penalty remains armed.
- Exact fix: point the notice at `record_construction_review`, or add a `construction_review` branch to `file_report` that calls `recordConstructionReview`.
- Positive regression: after `record_construction_review yearIndex=<current>`, the Night check posts no penalty.
- Negative regression: a notice code with no registered enabling tool resolves to `undefined` rather than a silently successful wrong tool.

## MP-03 - Overdue alert clears after the penalty while the fee is still unpaid

- Severity: Medium
- Evidence: source-verified
- Symbols: `engine/manure-storage.ts:1270-1283`, `engine/compliance.ts:649-713`, `engine/manure-storage.ts:1296-1301`.
- Why it matters: `mmpCadenceView` skips a year once `mmp_penalized:<year>` is recorded, so `manure:mmp_overdue` disappears even though the annual update is unpaid; `mmpOverduePenaltyCents` is an uncalled wrapper.
- Exact fix: distinguish `penalized` from `paid` in `mmpCadenceView` and keep the alert while `lastAnnualFeePaidYearIndex` is behind; delete or wire `mmpOverduePenaltyCents`.
- Positive regression: after the Night penalty the alert remains with a "penalized, still unpaid" message and the `file_report` tool.
- Negative regression: once the annual update is filed, the alert clears.

## MP-04 - Five-year retention window and record caps are hardcoded

- Severity: Low
- Evidence: source-verified
- Symbols: `engine/manure-management.ts:28`; `tools/registry/compliance.ts:148-154`; `engine/state/manure-invariants.ts`.
- Why it matters: the retention window is a module constant compared by an exact arithmetic expression in the invariant, and the facility/windrow/haul caps are literals; none can be tuned per ruleset without editing both handler and invariant.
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
