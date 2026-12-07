# Findings and fixes — deadline-horizon farmer

Severity-ranked. Evidence class: `source-verified` means the claim is proved from the cited `file:line` by reading; no runtime probe was authorized ("not re-probed").

## Summary

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 1 |
| Low | 3 |

## F05-1 (Medium, source-verified) — obligation deadline entry lacks year wrap, so a past-calendar obligation is treated as near-term

- **File/symbol:** `src/farmbench/engine/observe-alerts.ts#obligationDeadline` (lines 249-264), called from `src/farmbench/engine/observe-views.ts` (lines 3466-3468).
- **Why:** `daysUntil` is computed as `obligation.dueDay - day` with no year rollover. `state.obligations` persists `ObligationState` records (state/types.ts:401), and obligations can be created mid-year (e.g. `labour-compliance.ts:428`). If `dueDay < clock.day`, `daysUntil` becomes a large negative number, which still satisfies the near-term filter `daysUntil <= NEAR_TERM_DEADLINE_DAYS` (observe-views.ts:3472) and sorts *first* (observe-views.ts:3492-3494), crowding genuinely upcoming deadlines out of the 8-slot prompt slice. Contrast `upcomingObligationItems`, which resolves `dueYearIndex` with wrap (obligations-night.ts:122-137).
- **Exact fix:** in `obligationDeadline`, compute `daysUntil: daysUntilYearDay(yearIndex, obligation.dueDay, yearIndex, day)` (already exported from observe-alerts.ts:470) and resolve the due year like `upcomingObligationItems`; or drop obligations whose resolved ordinal is in the past.
- **Positive regression scenario:** obligation `dueDay=1`, clock day 200 → `daysUntil` ≈ 166 (next year), not −199; it must not appear ahead of a day-205 payable.
- **Negative regression scenario:** obligation `dueDay=205`, clock day 200 → still `daysUntil=5` and still surfaced.

## F05-2 (Low, source-verified) — dec10 cutoff fallback injected unconditionally, outside the named window

- **File/symbol:** `src/farmbench/engine/observe-views.ts` (lines 3458, 3474-3491).
- **Why:** when `named` does not contain `insurance:rma:dec10_cutoff` (e.g. it was filtered by the `>= -7 && <= 60` window), the fallback is pushed with `dueYearIndex: clock.yearIndex` regardless of whether the cutoff already passed. That can emit a negative-`daysUntil` deadline that never went through the window filter applied to `named`.
- **Exact fix:** only push the fallback when `daysUntilYearDay(clock.yearIndex, dec10CutoffDay, clock.yearIndex, clock.day)` is within `[-7, NAMED_DEADLINE_HORIZON_DAYS]`, using the same wrap helper.
- **Positive regression scenario:** day 350 (after Dec 10) → no negative dec10 entry.
- **Negative regression scenario:** day 340 → dec10 at ~+25 days still shown with `report_crop_loss`.

## F05-3 (Low, source-verified) — prompt-level deadline cap keeps only 8 entries

- **File/symbol:** `src/farmbench/providers/prompt.ts#truncatePromptToFloor` (line 459: `observation.deadlines.slice(0, 8)`).
- **Why:** the observation's 60-day named set can hold dozens of entries; the model only receives the 8 nearest by `daysUntil`. A lease notice or RMA cutoff at day ~55 can be absent from the prompt even though present in `Observation.deadlines`. `droppedCritical`/`nearestDeadlines` preserve dropped *alerts*, not dropped *deadlines*.
- **Mitigating evidence:** enabling tools are collected from the full deadlines list before the cap (`visibleToolNames`, prompt.ts:345-347), so the action tool stays discoverable even when the row is hidden.
- **Exact fix:** after the slice, add a compact `droppedDeadlines` summary (id, daysUntil, enablingTool) analogous to `droppedWarnings`.
- **Positive regression scenario:** 12 deadlines, a lease notice at rank 10 → appears in `droppedDeadlines` with `give_lease_notice`.
- **Negative regression scenario:** 3 deadlines → unchanged output.

## F05-4 (Low, documentation nuance) — the "~3-day payable window" is only the deadlines filter

- **File/symbol:** `src/farmbench/engine/observe-views.ts` (line 29 `NEAR_TERM_DEADLINE_DAYS = 3`; line 3593 cashFlow horizon 14); `obligations-night.ts:64` default horizon 30.
- **Why:** the prompt's "short (about 3-day) payable window" is the observation `deadlines` filter for `state.obligations`/`state.scheduled`; `cashFlow` uses 14 days and `get_upcoming_obligations` uses the caller's horizon (default 30). Not a defect; recorded so the stage docs do not over-claim a single window.
- **Exact fix:** none required; optionally name the three windows explicitly in `lat.md/tools.md#Observations`.
- **Positive regression scenario:** n/a (documentation).
- **Negative regression scenario:** n/a.

## What works (not findings)

- Named deadlines use the 60-day horizon and are merged with the 3-day payables: `NAMED_DEADLINE_HORIZON_DAYS = 60` (observe-alerts.ts:209), merge at observe-views.ts:3459-3473.
- Lease notice/renewal (observe-alerts.ts:681-699) and RMA sales-closing/acreage/premium/dec10 (observe-alerts.ts:603-633) are in the named set, contradicting the prompt's suspected "omitted by a short window" seam.
- Lease rent is re-surfaced from `upcomingObligationItems(state, 60)` (observe-alerts.ts:717-728).
