# Stage 2 - What it actually does versus what it only records

Fixed audit parameters: seed `farmbench-audit-nutritionist-01` · ruleset `realism_v1` ·
canonical `standard` opening · 365-day horizon · runtime **not re-probed**.

## Scope

Does a consultation only produce a suggestion, or does it (directly or through a hidden
caller) change feed inventory, FCR or herd state? Does the 12,000-cent fee alone improve
production?

## Evidence matrix

| Gate | Evidence | Result | Class |
|---|---|---|---|
| Executed | Reply writer `advanceConsultationNight` only maps requests: it sets `confidence`, `suggestion`, `conflictNoted`, optional deliverables, optional `contractReview`, appends `CONSULT_REPLY_READY` notices, adds accountant document keys, and adjusts counterparty reputation (`consultation.ts:593-788`) | Pass | source-verified |
| Effective | No inventory, herd, ration or feed field is written by the reply path; for the nutritionist the only side effects are the record fields, one notice and reputation | Pass | source-verified |
| Effective | `applyNutritionistAdvice` is called only from `manage_consultation action=apply_advice` (`src/farmbench/tools/registry/consultation.ts:279-294`); no Night system, automation rule or scheduler path calls it | Pass | source-verified |
| Effective | Booking posts `professional_fees` debit / `cash` credit and creates the record; it touches no production field (`consultation.ts:507-547`) | Pass | source-verified |
| Effective | A non-actionable reply (`investigate`, `no_action`, `seek_second_opinion`) is consumed by `apply_advice` with `rationId: null` and no state change (NUT-M5) | Gap | source-verified |
| Observable | The reply is distinguishable from an executed action: `adviceApplied` is only set by the apply handler, and the status row exposes suggestion, confidence, conflict and `adviceApplied` (`registry/consultation.ts:253-275`) | Pass | source-verified |

## Full trace

1. Booking: `requestConsultation` validates, charges `specialist.costCents`, stores the
   record with `briefQuality`, arrival and expiry, and adjusts nutritionist reputation by
   `+1` (`consultation.ts:367-586`). No production state is read or written.
2. Reply: at the first Night at/after arrival, `advanceConsultationNight` draws on
   `consult.reliability`, derives confidence from `accuracy * briefQuality - bias + noise`,
   chooses one of the four confident suggestions (or `seek_second_opinion` below 0.6),
   sets `conflictNoted` for a conflicted specialist, and appends a notice
   (`consultation.ts:605-712`, `749-759`).
3. Ration effect: only an explicit `apply_advice` call maps a plan-changing reply onto a
   herd (`consultation.ts:840-1060`). It consumes feed lots into `feedReserveKg`/
   `feedReserveValueCents`, writes `feedLot.components/rationId`, and clears mineral flags.
4. The fee is an expense plus a cash reduction; it cannot raise output. No code path
   converts the fee itself into production.
5. The only "hidden" concern is the reverse: a no-op apply that reports success
   (NUT-M5) and the mineral-flag clearing without supply (NUT-M1).

## Findings

- **NUT-M5** (Medium): non-actionable replies are consumed without an action.
- **NUT-M1** (Medium): mineral flags are cleared without mineral supply.

## Stage result

**Partial.** The reply is genuinely advisory and never mutates herd/feed state, and no
hidden caller turns advice into a free ration change; but the apply action can report
success without applying anything, and it falsifies mineral state.
