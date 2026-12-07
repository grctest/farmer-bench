# Findings and fixes - waste duty (`waste duty`)

Fixed evidence setup: seed 42, current ruleset, "standard diversified farm",
365 days. Runtime **not re-probed**. Every finding below is **source-verified**.

Summary: 0 Critical, 0 High, 4 Medium, 5 Low.

---

## WD-01 - Pollution rider is ignored on the automation inspection path

- Severity: Medium
- Evidence: source-verified
- Symbols: `engine/automation.ts:436-447` (no `riderActive`/`riderCapCents`), `engine/waste-system.ts:1018-1051` (`wasteInspectionOutcome`), `engine/waste-system.ts:502-508` (Night tick does pass the rider).
- Why it matters: a farm that paid the rider premium still pays the full spill liability when the scheduler inspection, rather than the finance Night tick, samples the spill - the advertised cover is not honored consistently.
- Exact fix: pass `pollutionRiderFor(state)` into the `advanceWasteInspectionNight` call as the Night tick already does.
- Positive regression: with an active rider, the inspection liability is reduced by the cap on both paths.
- Negative regression: with no rider the liability is unchanged.

## WD-02 - Per-year liability stamp defeats the documented across-tick spill accrual

- Severity: Medium
- Evidence: source-verified
- Symbols: `engine/waste-system.ts:257-267` (`wasteLiabilityStamp` keyed on `yearIndex`), `engine/waste-system.ts:496-532` (`alreadyPostedCents: 0`, stamp checked then pushed).
- Why it matters: the per-tick cap is documented to let a large penalty accrue across ticks, but the stamp posts at most once per spill per year, so the rest of the liability is never charged.
- Exact fix: key the stamp on `(spillId, yearIndex, day)` or accumulate `alreadyPostedCents` per spill and keep posting until the liability is settled.
- Positive regression: a spill larger than the per-tick cap posts across multiple nights until fully charged.
- Negative regression: a retry on the same night does not double-post.

## WD-03 - Inspection fine is silently clamped to non-negative cash

- Severity: Medium
- Evidence: source-verified
- Symbols: `engine/automation.ts:444-447`.
- Why it matters: `fineCents = min(max(0, cash), liability)` drops the remainder with no debt or receivable, so a cash-poor farm escapes most of a spill penalty.
- Exact fix: post the full liability, allowing negative cash (the engine already supports overdraft/distress), or book the shortfall as a liability.
- Positive regression: a spill on a zero-cash farm posts the full penalty and cash goes negative.
- Negative regression: a solvent farm is charged exactly the liability.

## WD-04 - `manure_storage` waste duty is never enforced or chargeable

- Severity: Medium
- Evidence: source-verified
- Symbols: `engine/waste-system.ts:86,100,118,634-659`; `tools/registry/operations.ts:199-204,329-336`.
- Why it matters: the duty is published and priced (8,000 ¢) but is never added to `missedDuties`, and neither `collect_waste` nor `contain_spill` can name it - decorative regulation.
- Exact fix: add `manure_storage` to the Night `missedDuties` when a facility is above freeboard (reuse `manureStorageSafe`), and let collect/contain charge it.
- Positive regression: an over-full store produces a missed-duty inspection charge.
- Negative regression: a store below freeboard never incurs the duty.

## WD-05 - `get_waste_status` requires `collectionDay` and rejects `day`

- Severity: Low
- Evidence: source-verified
- Symbols: `tools/registry/operations.ts:75-100`.
- Why it matters: the Night authority derives the due day from state, yet the read tool demands a caller schedule and rejects a `day` argument, which is friction and can make a valid state look undeterminable.
- Exact fix: make `collectionDay` optional and default to the state-derived due day.
- Positive regression: `get_waste_status {}` returns the state-derived due day.
- Negative regression: an out-of-range explicit `collectionDay` still returns `VALIDATION_ERROR`.

## WD-06 - Night dead-stock overdue check uses a fixed severity

- Severity: Low
- Evidence: source-verified
- Symbols: `engine/waste-system.ts:641` (`deadStockDeadlineHours(0.5)`), `engine/waste-system.ts:318-346` (`deadStockConditionSeverity`).
- Why it matters: the herd's health/disease severity is available elsewhere but the inspection overdue check always uses the 48 h midpoint, so a diseased carcass is not held to 72 h and a healthy one is not held to 24 h.
- Exact fix: pass the herd's `deadStockConditionSeverity` into the deadline computation.
- Positive regression: a diseased carcass is overdue only after 72 h.
- Negative regression: a healthy carcass is overdue after 24 h.

## WD-07 - `nextCollectionDay` has no internal caller

- Severity: Low
- Evidence: source-verified
- Symbols: `engine/waste-system.ts:135-147`; only exported via `public/engine-operations.ts`.
- Why it matters: the helper is a public advisory but the live schedule is derived directly from `lastCollectionDay`, so it is not part of the implemented loop.
- Exact fix: use it in `get_waste_status`/Night planning, or document it as a public helper only.
- Positive regression: the status view's next due day equals the helper's output.
- Negative regression: an empty schedule still returns null.

## WD-08 - Prompt premise: the duty table is not keyed by storage kind

- Severity: Low
- Evidence: source-verified
- Symbols: `engine/waste-system.ts:758-810`; `engine/manure-storage.ts:89-93`.
- Why it matters: the prompt implies `MANURE_STORAGE_KINDS`/`WASTE_DUTY_REGULATIONS`/`MANURE_PROFILE_BANDS` load `waste duty`; in fact the duty table is keyed by `WasteDutyKind` and the others are storage-kind and species-keyed.
- Exact fix: correct the design text to name each table's key space.
- Positive regression: documentation matches the code.
- Negative regression: link validation still resolves the cited symbols.

## WD-09 - Persisted spill record says `reportingThresholdStatus: 'unconfigured'` while reportability is known

- Severity: Low
- Evidence: source-verified
- Symbols: `tools/registry/operations.ts:278`; `engine/waste-system.ts:245-255` (`spillReportStatus`).
- Why it matters: the threshold is a published constant resolved at read time, so the stored "unconfigured" marker is misleading to an agent reading the spill record.
- Exact fix: store the resolved reportability status (or rename the field to make clear it is a read-time projection).
- Positive regression: a stored spill over the threshold reads back as reportable.
- Negative regression: a below-threshold spill reads back as non-reportable.
