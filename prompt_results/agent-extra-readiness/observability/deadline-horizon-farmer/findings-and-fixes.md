# Findings and fixes — deadline-horizon farmer

Severity-ranked. Evidence class: `source-verified` means the claim is proved from the cited `file:line` by reading; no runtime probe was authorized ("not re-probed").

## Summary

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 0 |
| Low | 5 |

(Original: Medium 1, Low 3; F05-1 re-graded Medium -> Low and NEW-01 added in the enhancement pass.)

## F05-1 (Medium -> Low, corrected) — obligation deadline entry lacks year wrap, so a past-calendar obligation is treated as near-term

- **File/symbol:** `src/farmbench/engine/observe-alerts.ts#obligationDeadline` (lines 249-264), called from `src/farmbench/engine/observe-views.ts` (lines 3466-3468).
- **Why:** `daysUntil` is computed as `obligation.dueDay - day` with no year rollover. `state.obligations` persists `ObligationState` records (state/types.ts:401), and obligations can be created mid-year (e.g. `labour-compliance.ts:428`). If `dueDay < clock.day`, `daysUntil` becomes a large negative number, which still satisfies the near-term filter `daysUntil <= NEAR_TERM_DEADLINE_DAYS` (observe-views.ts:3472) and sorts *first* (observe-views.ts:3492-3494), crowding genuinely upcoming deadlines out of the 8-slot prompt slice. Contrast `upcomingObligationItems`, which resolves `dueYearIndex` with wrap (obligations-night.ts:122-137).
- **Exact fix:** in `obligationDeadline`, compute `daysUntil: daysUntilYearDay(yearIndex, obligation.dueDay, yearIndex, day)` (already exported from observe-alerts.ts:470) and resolve the due year like `upcomingObligationItems`; or drop obligations whose resolved ordinal is in the past.
- **Positive regression scenario:** obligation `dueDay=1`, clock day 200 → `daysUntil` ≈ 166 (next year), not −199; it must not appear ahead of a day-205 payable.
- **Negative regression scenario:** obligation `dueDay=205`, clock day 200 → still `daysUntil=5` and still surfaced.

Re-verified: `obligationDeadline` still computes `daysUntil: obligation.dueDay - day` with `dueYearIndex: yearIndex` (`src/farmbench/engine/observe-alerts.ts:249-264`); the near-term filter is still one-sided `daysUntil <= NEAR_TERM_DEADLINE_DAYS` and the merge sorts ascending (`observe-views.ts:3466-3472`, `:3492-3494`); `daysUntilYearDay` does not wrap (`observe-alerts.ts:470-477`) (source-verified).

Correction (citation + reachability): `labour-compliance.ts:428` appends to `extendedSystems.compliance.obligations` (`LabourObligationRecord`: filingId/yearIndex/dueDay/chargedCents), not to `FarmCore.obligations` (`ObligationState`, kind only `lease_rent`, `engine/state/finance-state.ts:53-58`). A grep over `src/farmbench` finds no writer for `FarmCore.obligations`; the standard scenario seeds `obligations: []` (`engine/scenario.ts:787`). So the no-wrap arithmetic is real but latent in a fresh standard run (it would be Medium again for a persisted run carrying obligations). Re-graded Medium -> Low.

Scope extension: `scheduledDeadline` (`observe-alerts.ts:448-466`) has the same one-sided exposure for overdue `state.scheduled` rows, and those rows are created at runtime.

Improved fix: resolve the due year wrap-aware (`dueDay >= day ? yearIndex : yearIndex + 1`, matching `upcomingObligationItems` at `obligations-night.ts:122-137`) in both `obligationDeadline` and `scheduledDeadline`, and add a lower bound (e.g. `>= -7`) to the near-term filter at `observe-views.ts:3472`. Positive regression: `dueDay=1` at day 200 does not sort ahead of a day-205 payable; negative regression: `dueDay=205` at day 200 still shows at 5.

## F05-2 (Low, scope corrected) — dec10 cutoff fallback injected unconditionally, outside the named window

- **File/symbol:** `src/farmbench/engine/observe-views.ts` (lines 3458, 3474-3491).
- **Why:** when `named` does not contain `insurance:rma:dec10_cutoff` (e.g. it was filtered by the `>= -7 && <= 60` window), the fallback is pushed with `dueYearIndex: clock.yearIndex` regardless of whether the cutoff already passed. That can emit a negative-`daysUntil` deadline that never went through the window filter applied to `named`.
- **Exact fix:** only push the fallback when `daysUntilYearDay(clock.yearIndex, dec10CutoffDay, clock.yearIndex, clock.day)` is within `[-7, NAMED_DEADLINE_HORIZON_DAYS]`, using the same wrap helper.
- **Positive regression scenario:** day 350 (after Dec 10) → no negative dec10 entry.
- **Negative regression scenario:** day 340 → dec10 at ~+25 days still shown with `report_crop_loss`.

Re-verified: fallback at `src/farmbench/engine/observe-views.ts:3474-3491`; `daysUntilYearDay` is `(dueYearIndex - yearIndex) * 365 + dueDay - day` with no wrap (`observe-alerts.ts:470-477`) (source-verified).

Scope correction: because the fallback pins `dueYearIndex: clock.yearIndex`, the row is outside the named window year-round, not only after the cutoff - e.g. day 100 yields about +244 days and day 350 yields about -24 days. The proposed `[-7, 60]` gate fixes both cases; fix is valid as written.

## F05-3 (Low, source-verified) — prompt-level deadline cap keeps only 8 entries

- **File/symbol:** `src/farmbench/providers/prompt.ts#truncatePromptToFloor` (line 459: `observation.deadlines.slice(0, 8)`).
- **Why:** the observation's 60-day named set can hold dozens of entries; the model only receives the 8 nearest by `daysUntil`. A lease notice or RMA cutoff at day ~55 can be absent from the prompt even though present in `Observation.deadlines`. `droppedCritical`/`nearestDeadlines` preserve dropped *alerts*, not dropped *deadlines*.
- **Mitigating evidence:** enabling tools are collected from the full deadlines list before the cap (`visibleToolNames`, prompt.ts:345-347), so the action tool stays discoverable even when the row is hidden.
- **Exact fix:** after the slice, add a compact `droppedDeadlines` summary (id, daysUntil, enablingTool) analogous to `droppedWarnings`.
- **Positive regression scenario:** 12 deadlines, a lease notice at rank 10 → appears in `droppedDeadlines` with `give_lease_notice`.
- **Negative regression scenario:** 3 deadlines → unchanged output.

Re-verified: `observation.deadlines.slice(0, 8)` at `src/farmbench/providers/prompt.ts:459`; deadline enabling tools collected before the cap at `:345-347` (source-verified). Fix is valid as written.

## F05-4 (Low, documentation nuance) — the "~3-day payable window" is only the deadlines filter

- **File/symbol:** `src/farmbench/engine/observe-views.ts` (line 29 `NEAR_TERM_DEADLINE_DAYS = 3`; line 3593 cashFlow horizon 14); `obligations-night.ts:64` default horizon 30.
- **Why:** the prompt's "short (about 3-day) payable window" is the observation `deadlines` filter for `state.obligations`/`state.scheduled`; `cashFlow` uses 14 days and `get_upcoming_obligations` uses the caller's horizon (default 30). Not a defect; recorded so the stage docs do not over-claim a single window.
- **Exact fix:** none required; optionally name the three windows explicitly in `lat.md/tools.md#Observations`.
- **Positive regression scenario:** n/a (documentation).
- **Negative regression scenario:** n/a.

Re-verified: `NEAR_TERM_DEADLINE_DAYS = 3` at `src/farmbench/engine/observe-views.ts:29`; cashFlow horizon 14 at `:3593`; `upcomingObligationItems` default 30 at `obligations-night.ts:64` (source-verified). Documentation nuance confirmed as accurate.

## NEW-01 (Low, source-verified) — several named deadlines carry no enabling tool

- **File/symbol:** `src/farmbench/engine/observe-alerts.ts#namedDeadlines` pushes without `enablingTool` at `:619-625` (`insurance:rma:premium_due`), `:634-656` (per-policy sales closing, acreage report, premium due), `:657-669` (certification expiry). `DeadlineObservation.enablingTool` is optional (`observe.ts:1483-1484`).
- **Why:** the lens is "the agent sees the relevant state and enabling tools before it acts". These rows tell the agent a date but not which tool settles it, unlike lease (`give_lease_notice`), RMA dec10 (`report_crop_loss`), filings and contract entries in the same function. Stage 6's "enablingTool on each deadline" is therefore not true.
- **Fix:** attach the registered settlement tool per source (e.g. `apply_certification` for certification expiry; the insurance billing/enrolment tool for premium due and policy dates), or document explicitly why no tool applies. Extend the existing `validateRegisteredToolReference` guard to every push.
- **Positive regression:** every `namedDeadlines` row has a validated `enablingTool`; **negative regression:** rows with no applicable tool stay untagged but are listed in a documented allow-list.

## What works (not findings)

- Named deadlines use the 60-day horizon and are merged with the 3-day payables: `NAMED_DEADLINE_HORIZON_DAYS = 60` (observe-alerts.ts:209), merge at observe-views.ts:3459-3473.
- Lease notice/renewal (observe-alerts.ts:681-699) and RMA sales-closing/acreage/premium/dec10 (observe-alerts.ts:603-633) are in the named set, contradicting the prompt's suspected "omitted by a short window" seam.
- Lease rent is re-surfaced from `upcomingObligationItems(state, 60)` (observe-alerts.ts:717-728).

## Enhancement pass summary

| ID | Disposition | Note |
| --- | --- | --- |
| F05-1 | Corrected (Medium -> Low) | No-wrap arithmetic confirmed (`observe-alerts.ts:249-264`) but `FarmCore.obligations` has no writer and the cited `labour-compliance.ts:428` is a different array; same issue extends to `scheduledDeadline` |
| F05-2 | Corrected (Low) | Fallback confirmed; it is out-of-window year-round, not only after Dec 10 (no wrap in `daysUntilYearDay`) |
| F05-3 | Confirmed | 8-deadline prompt cap at `prompt.ts:459`; enabling tools collected before the cap |
| F05-4 | Confirmed | 3-day observation filter vs 14-day cashFlow vs 30-day default horizon |
| NEW-01 | New (Low) | Several named deadlines lack an enabling tool |

Confirmed 2, corrected 2, invalidated 0, new 1. Runtime not re-probed (no dispatcher probe authorized).
