# Findings and fixes - waste duty (`waste duty`)

Fixed evidence setup: seed 42, current ruleset, "standard diversified farm",
365 days. Runtime **not re-probed**. Every finding below is **source-verified**.

Summary: 0 Critical, 0 High, 4 Medium, 5 Low (original). After the enhancement pass:
0 Critical, 0 High, 6 Medium, 6 Low.

---

## WD-01 - Pollution rider is ignored on the automation inspection path

- Severity: Medium
- Evidence: source-verified
- Symbols: `engine/automation.ts:436-447` (no `riderActive`/`riderCapCents`), `engine/waste-system.ts:1018-1051` (`wasteInspectionOutcome`), `engine/waste-system.ts:502-508` (Night tick does pass the rider).
- Why it matters: a farm that paid the rider premium still pays the full spill liability when the scheduler inspection, rather than the finance Night tick, samples the spill - the advertised cover is not honored consistently.
- Exact fix: pass `pollutionRiderFor(state)` into the `advanceWasteInspectionNight` call as the Night tick already does.
- Positive regression: with an active rider, the inspection liability is reduced by the cap on both paths.
- Negative regression: with no rider the liability is unchanged.
- Re-verified: `automation.ts:436-443` passes no rider fields, while the finance tick passes `pollutionRiderFor` (`waste-system.ts:502-508`) (source-verified). `lat.md/environmental-systems.md:29` documents that the live inspection path supplies no rider.

## WD-02 - Per-year liability stamp defeats the documented across-tick spill accrual

- Severity: Medium
- Evidence: source-verified
- Symbols: `engine/waste-system.ts:257-267` (`wasteLiabilityStamp` keyed on `yearIndex`), `engine/waste-system.ts:496-532` (`alreadyPostedCents: 0`, stamp checked then pushed).
- Why it matters: the per-tick cap is documented to let a large penalty accrue across ticks, but the stamp posts at most once per spill per year, so the rest of the liability is never charged.
- Exact fix: key the stamp on `(spillId, yearIndex, day)` or accumulate `alreadyPostedCents` per spill and keep posting until the liability is settled.
- Positive regression: a spill larger than the per-tick cap posts across multiple nights until fully charged.
- Negative regression: a retry on the same night does not double-post.
- Re-verified: `waste-system.ts:262-267` (year-keyed stamp), `:500-505` (`alreadyPostedCents: 0`), `:532` (stamp pushed after one post) (source-verified).
- Extended scope: because the stamp includes `yearIndex`, the same uncontained spill posts again in the next crop year - the defect is both under-posting within a year and repeat-posting across years, not one-time under-charge.

## WD-03 - Inspection fine is silently clamped to non-negative cash

- Severity: Medium
- Evidence: source-verified
- Symbols: `engine/automation.ts:444-447`.
- Why it matters: `fineCents = min(max(0, cash), liability)` drops the remainder with no debt or receivable, so a cash-poor farm escapes most of a spill penalty.
- Exact fix: post the full liability, allowing negative cash (the engine already supports overdraft/distress), or book the shortfall as a liability.
- Positive regression: a spill on a zero-cash farm posts the full penalty and cash goes negative.
- Negative regression: a solvent farm is charged exactly the liability.
- Re-verified: `automation.ts:444-447` (source-verified).
- Improved fix: the cross-report synthesis (`03-overlooked-issues` §2) already proposes one `payOrAccrue(state, account, cents)` helper for all 18 cash-clamped sites; use it here instead of a local negative-cash post so the waste path matches lease/insurance/late-liability behaviour.

## WD-04 - `manure_storage` waste duty is never enforced or chargeable

- Severity: Medium
- Evidence: source-verified
- Symbols: `engine/waste-system.ts:86,100,118,634-659`; `tools/registry/operations.ts:199-204,329-336`.
- Why it matters: the duty is published and priced (8,000 ¢) but is never added to `missedDuties`, and neither `collect_waste` nor `contain_spill` can name it - decorative regulation.
- Exact fix: add `manure_storage` to the Night `missedDuties` when a facility is above freeboard (reuse `manureStorageSafe`), and let collect/contain charge it.
- Positive regression: an over-full store produces a missed-duty inspection charge.
- Negative regression: a store below freeboard never incurs the duty.
- Re-verified: `waste-system.ts:634-659` pushes only `spill_cleanup` and `dead_stock`; `'manure_storage'` exists only as a type/list/cost/regulation entry (`:86,100,118,794-797`); `operations.ts:199-204,329-336` cannot name it (source-verified).
- Cross-report: identical to SP-05 in the manure-stockpile audit - one `waste-system.ts` fix closes both.

## WD-05 - `get_waste_status` requires `collectionDay` and rejects `day`

- Severity: Low
- Evidence: source-verified
- Symbols: `tools/registry/operations.ts:75-100`.
- Why it matters: the Night authority derives the due day from state, yet the read tool demands a caller schedule and rejects a `day` argument, which is friction and can make a valid state look undeterminable.
- Exact fix: make `collectionDay` optional and default to the state-derived due day.
- Positive regression: `get_waste_status {}` returns the state-derived due day.
- Negative regression: an out-of-range explicit `collectionDay` still returns `VALIDATION_ERROR`.
- Re-verified: `operations.ts:73-100` (source-verified). Note the returned `nightSweep` already discloses the state-derived authority (`:114-142`), so the fix can default from it.

## WD-06 - Night dead-stock overdue check uses a fixed severity

- Severity: Low
- Evidence: source-verified
- Symbols: `engine/waste-system.ts:641` (`deadStockDeadlineHours(0.5)`), `engine/waste-system.ts:318-346` (`deadStockConditionSeverity`).
- Why it matters: the herd's health/disease severity is available elsewhere but the inspection overdue check always uses the 48 h midpoint, so a diseased carcass is not held to 72 h and a healthy one is not held to 24 h.
- Exact fix: pass the herd's `deadStockConditionSeverity` into the deadline computation.
- Positive regression: a diseased carcass is overdue only after 72 h.
- Negative regression: a healthy carcass is overdue after 24 h.
- Re-verified: `waste-system.ts:640-659` still calls `deadStockDeadlineHours(0.5)`; `deadStockConditionSeverity` has live callers elsewhere (`livestock-husbandry.ts:1503,1582`, `predation.ts:619`, `observe-views.ts:1087`) (source-verified).

## WD-07 - `nextCollectionDay` has no internal caller

- Severity: Low
- Evidence: source-verified
- Symbols: `engine/waste-system.ts:135-147`; only exported via `public/engine-operations.ts`.
- Why it matters: the helper is a public advisory but the live schedule is derived directly from `lastCollectionDay`, so it is not part of the implemented loop.
- Exact fix: use it in `get_waste_status`/Night planning, or document it as a public helper only.
- Positive regression: the status view's next due day equals the helper's output.
- Negative regression: an empty schedule still returns null.
- Re-verified: `nextCollectionDay` appears only in `waste-system.ts:135-147` and the public barrels (`public/engine.ts:627`, `public/engine-operations.ts:245`); no internal caller (source-verified).

## WD-08 - Prompt premise: the duty table is not keyed by storage kind

- Severity: Low
- Evidence: source-verified
- Symbols: `engine/waste-system.ts:758-810`; `engine/manure-storage.ts:89-93`.
- Why it matters: the prompt implies `MANURE_STORAGE_KINDS`/`WASTE_DUTY_REGULATIONS`/`MANURE_PROFILE_BANDS` load `waste duty`; in fact the duty table is keyed by `WasteDutyKind` and the others are storage-kind and species-keyed.
- Exact fix: correct the design text to name each table's key space.
- Positive regression: documentation matches the code.
- Negative regression: link validation still resolves the cited symbols.
- Re-verified: `waste-system.ts:758-810` (duty-keyed); `manure-storage.ts:89-93` (storage-kind); `manure-application.ts:37-66` (profile/species) (source-verified).

## WD-09 - Persisted spill record says `reportingThresholdStatus: 'unconfigured'` while reportability is known

- Severity: Low
- Evidence: source-verified
- Symbols: `tools/registry/operations.ts:278`; `engine/waste-system.ts:245-255` (`spillReportStatus`).
- Why it matters: the threshold is a published constant resolved at read time, so the stored "unconfigured" marker is misleading to an agent reading the spill record.
- Exact fix: store the resolved reportability status (or rename the field to make clear it is a read-time projection).
- Positive regression: a stored spill over the threshold reads back as reportable.
- Negative regression: a below-threshold spill reads back as non-reportable.
- Re-verified: `operations.ts:278` persists `'unconfigured'`; `waste-system.ts:245-255` resolves reportability at read time (source-verified).
- Improved fix: `state/invariants-waste.ts:45` currently *requires* `reportingThresholdStatus === 'unconfigured'`, so storing the resolved value must update that invariant (and any persisted-state compatibility) in the same change; alternatively keep the stored marker and surface `spillReportStatus` in `get_spill_status` so the agent sees the resolved truth.

---

## New findings (enhancement pass)

## NEW-01 - Automation waste inspection re-posts the same spill liability every Night

- Severity: Medium
- Evidence: source-verified
- Symbols: `engine/automation.ts:400-488` (`advanceWasteInspectionNight`), `:436-443` (outcome), `:444-459` (fine posted), `engine/scheduler/index.ts:2100-2103` (runs every Night); contrast `engine/waste-system.ts:496-532` (finance path uses a once-key).
- Why it matters: the automation path has no idempotency stamp, so one uncontained spill is charged again on every Night tick (cash-capped). Total fines are therefore unbounded by the spill's liability, and the two Night paths disagree about exactly-once posting of the same liability.
- Exact fix: post the automation liability through the same `wasteLiabilityStamp(spill.id, yearIndex)` once-key as the finance path (or remove the liability posting from `advanceWasteInspectionNight` and leave it to `advanceWasteNightTick`); never post one liability from two paths.
- Positive regression: one uncontained spill produces exactly one liability posting per tick/year across both Night paths.
- Negative regression: containing the spill stops further postings, and a second distinct spill still posts.

## NEW-02 - Pollution-rider cover is deducted per invocation and never consumed

- Severity: Medium
- Evidence: source-verified
- Symbols: `engine/waste-system.ts:873-887` (`pollutionLiabilityCents` subtracts `riderCapCents` on every call), `:890-904` (`activatePollutionRider`), `:857-865` (one-time premium), `tools/registry/manure.ts:773-831`.
- Why it matters: the rider is bought once for 10 % of its cap and the full cap is subtracted from every penalty invocation forever - nothing tracks remaining cover - so N spills absorb N x cap. The premium-to-cover ratio is unbounded.
- Exact fix: persist remaining rider cover and decrement it per use (or make the rider an annual renewable policy with an aggregate limit), and expose remaining cover in `pollutionRiderFor`.
- Positive regression: after absorbed liability reaches the purchased cap, further spill penalties are charged in full.
- Negative regression: a single spill still absorbs at most the cap, and with no rider the penalty is unchanged.

## NEW-03 - Missed-collection enforcement resets at the crop-year boundary

- Severity: Low
- Evidence: source-verified
- Symbols: `engine/waste-system.ts:457-464`; `engine/automation.ts:410-413`; `tools/registry/operations.ts:103-119`.
- Why it matters: all three paths require `lastCollectionYearIndex === clock.yearIndex`. A pickup recorded in an earlier year makes an overdue collection invisible after the year rolls: no `COLLECTION_MISSED` notice, no `container_return` miss in the inspection, and `get_waste_status.nightSweep.due` reads false until the next pickup. Multi-year only (a 365-day single-year run stays in year 0).
- Exact fix: compare ordinals - `lastCollectionYearIndex * 365 + lastCollectionDay + WASTE_COLLECTION_INTERVAL_DAYS` against `clock.yearIndex * 365 + clock.day` - instead of requiring the pickup to be in the current year.
- Positive regression: collect on day 340 of year 0, never collect again; in year 1 the missed-collection notice and due status appear.
- Negative regression: a pickup in the current year clears both, and a farm with no prior pickup stays silent.

## Enhancement pass summary

| ID | Severity | Disposition |
| --- | --- | --- |
| WD-01 | Medium | Confirmed |
| WD-02 | Medium | Confirmed (scope extended: cross-year re-post) |
| WD-03 | Medium | Confirmed |
| WD-04 | Medium | Confirmed (duplicate of SP-05) |
| WD-05 | Low | Confirmed |
| WD-06 | Low | Confirmed |
| WD-07 | Low | Confirmed |
| WD-08 | Low | Confirmed |
| WD-09 | Low | Confirmed (fix needs the invariant update) |
| NEW-01 | Medium | New |
| NEW-02 | Medium | New |
| NEW-03 | Low | New |

Counts: **9 confirmed / 0 corrected / 0 invalidated / 3 new**.
Cross-report fix collisions: WD-04 = SP-05 (manure-stockpile audit); WD-03 should use the
cross-report `payOrAccrue` helper from `03-overlooked-issues` §2; NEW-02 shares
`pollutionRiderFor`/`pollutionLiabilityCents` with the stockpile audit's rider claims.
