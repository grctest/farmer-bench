# Findings and fixes - solo DIY farmer

All findings are **source-verified** against the current tree. No dispatcher probe was run
(runtime not re-probed); the fixed evidence setup would be seed `1`, current ruleset,
"standard diversified farm", 365 days.

Severity scale: Critical (core-loop blocker / state corruption / harness crash / money
mint), High (advertised capability dead, materially misleading, economically exploitable,
major compliance gap), Medium (partial mechanic, hidden state, material agent friction),
Low (localized schema/document/helper drift).

## F-SOLO-01 - The owner hour cap is a readout, not a binding gate; the Night ceiling is 18h

- **Severity:** Medium (persona's defining constraint is not enforced)
- **Location:** `src/farmbench/engine/scheduler/index.ts:1900-1935`
  (`availableOperatorIds`), `src/farmbench/engine/scheduler/capacity.ts:567-585`
  (`ownerHoursForState`), `src/farmbench/engine/labor.ts:488-491` (12h cap, 1.5x),
  `src/farmbench/catalog/data/labour/labour.json:25`.
- **Why it matters:** in Morning/Afternoon/Evening the owner is always bindable regardless of hours used; only Night checks a ceiling, and that ceiling is `cap x overtimeMultiplier = 18h`, treating a pay rate as an hours allowance. A solo run can book more than the published 12-hour day, so capacity is understated as a constraint.
- **Fix:** check `ownerHoursUsed + HOURS_PER_ORDER_PHASE_TICK <= ownerHoursCap` in every phase; keep overtime as a pay band above the cap.
- **Regression scenarios:**
  - Positive: at 12 bound hours further binding is refused with an enabling tool (`end_phase`/`end_day`).
  - Negative: a caller cannot change the cap or band.

## F-SOLO-02 - Cancellation never books sunk cost (and would double-charge cash if fed)

- **Severity:** Medium (documented recovery accounting is dead)
- **Location:** `src/farmbench/engine/scheduler/carry-over.ts:641`, `:672-675`,
  `:784-830` (`applyResumeCancel`); `src/farmbench/engine/scheduler/index.ts:2148-2157`.
- **Why it matters:** `sunkCostPerAcre` is never supplied by any caller, so `sunkCostCents` is always 0 and every auto-cancel leaves the ledger untouched - the stage's "honest sunk costs" do not exist. If a rate were supplied, the posting (`losses` debit / `cash` credit) would charge cash again for cost already spent.
- **Fix:** decide the intent. For an abandonment penalty, rename to `abandonPenaltyPerAcre`, feed it from the order's consumed inputs and post it once; for pure sunk cost, book no cash.
- **Regression scenarios:**
  - Positive: cancelling a stale order emits one notice and (if a penalty is intended) one bounded posting.
  - Negative: no double cash charge for already-consumed inputs.

## F-SOLO-03 - `advance_one_day` returns a `skippedDay` object on a normal full-day advance

- **Severity:** Low (misleading result naming)
- **Location:** `src/farmbench/runner/dispatcher.ts:1432-1440`.
- **Why it matters:** the field says a day was skipped when the tool deliberately advanced a full day; an agent may think it lost time.
- **Fix:** rename to `advancedDay`/`dayAdvance` or omit it.

## F-SOLO-04 - Duplicated `throw` in `phaseCapacity`

- **Severity:** Low (code drift)
- **Location:** `src/farmbench/engine/scheduler/capacity.ts:500-510`.
- **Why it matters:** the same validation throw appears twice; harmless but a lint/dead-code smell that could hide an intended different check.
- **Fix:** delete the duplicate.

## Summary

| ID | Severity | Class |
| --- | --- | --- |
| F-SOLO-01 | Medium | owner cap not enforced / 18h band |
| F-SOLO-02 | Medium | sunk cost never booked |
| F-SOLO-03 | Low | misleading `skippedDay` |
| F-SOLO-04 | Low | duplicate throw |

Counts: Critical 0 · High 0 · Medium 2 · Low 2.

## Technical vs economic result

- **Technical support:** the solo loop is supported - owner-only capacity, phase cascade, wellbeing, resume/cancel and Night passes all exist and mostly behave. The defects are the non-binding hour cap and the dead sunk-cost path.
- **Economic viability:** **not established**. No fixed-seed no-hire margin exists and the dated mixed reference is unprofitable on seeds 1-3 (prior SOLO-01 remains open).
