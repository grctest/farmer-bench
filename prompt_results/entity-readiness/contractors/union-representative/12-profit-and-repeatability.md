# 12 — Profit and repeatability

## Scope

Reconcile the 5,000¢ cost against the value of correct wage/condition advice in
a fixed-seed season; a second engagement must work with a fresh 1-day lag;
report technical support and economic viability separately; do not infer value
from a scripted reference or a single seed.

## Evidence matrix

| Check | Result | Evidence class | Source |
|---|---|---|---|
| Fixed seed / ruleset / scenario recorded | not exercised — source-only pass | source-verified (documentation) | this report |
| Cost | 5,000¢ per accepted request | source-verified | `consultation.ts:83-90`, `:557-576` |
| Value (positive) | **none**: a confident union reply changes no wage, no working condition, no compliance/capacity variable | source-verified | `consultation.ts:1430-1500` |
| Value (negative) | adverse/stale advice blocks `pay_payroll`; late payroll compounds `payrollPenaltyNight` | source-verified | `labor-payroll.ts:51-62`; `finance/payroll-night.ts:95-140` |
| Repeatability | a second engagement works with a fresh 1-day lag (records retained up to 6/specialist/year, 24/year) | source-verified | `consultation.ts:476-491` |
| Repeat cap | 7th union request in a year → `RECORD_CAP_EXCEEDED` | source-verified | `consultation.ts:483-489` |
| Rebooking after expiry | stale advice → rebook; the identical brief is deduped for 90 days, so a reworded brief is required | source-verified | `consultation.ts:455-475`, `:1486-1490` |
| Second opinion cost | `resolve_second_opinion` costs 0 (extension bulletin) or a second paid consult; it clears no union gate | source-verified | `consultation.ts:1243-1345`, `:1476-1500` |
| Profit measurement | fee flows into NAV via cash; no consultation asset | source-verified | `scoring.ts:944`, `:1408-1468` |

## Analysis

Source-derived expected value (no runtime probe):

- **Cost:** 5,000¢ each time.
- **Benefit:** the union reply has no positive branch. Every "good" reply
  produces only the same state the farmer had before booking (payroll allowed).
- **Risk:** a low confidence (< 0.6) yields `seek_second_opinion` →
  `BELOW_ACTION_THRESHOLD` on `pay_payroll`. Given `briefQuality = clamp(0.6 +
  len/200, 0.6, 1.0)` and `confidence ∈ [accuracy*briefQuality − bias − 0.1,
  ... + 0.1]`, short briefs clear 0.6 only rarely; a long brief (≥ ~80 chars)
  clears typically. A block near the 7-day payroll deadline compounds
  `payrollPenaltyCents = (1 + rate)^days − 1` on the overdue bill.
- **Conclusion:** the engagement is negative expected value for an unconstrained
  agent. It becomes sensible only if a benchmark strategy requires a labour
  consult (e.g. to demonstrate the consultation path) or if URN-02 is fixed to
  add a real positive outcome.

## Repeatability

- Booking a second union consult in the same year works (up to 6/year),
  with a fresh 1-day lag and its own record/id.
- Booking the *same* brief within 90 days is rejected (`DUPLICATE_CONSULT`);
  the agent must change the brief.
- Expiry is 90 days from arrival (inclusive on expiry day); a stale record
  yields the payroll block and a new booking is required to clear it.

## Verdict

**Partially functional** (source-verified; not runtime-probed).

Technical support is functional (booking/resolution/ledger), but economic
viability is negative as currently implemented; value cannot be inferred from
a reference/scripted run or a single seed, and no such run was performed.

## Findings

- URN-02 (Medium): no wage/condition value; only a payroll gate.
- URN-03 (Medium): advertised second-opinion recovery does not clear the gate.
- URN-04 (Medium): published 1-day lag is one day optimistic.
