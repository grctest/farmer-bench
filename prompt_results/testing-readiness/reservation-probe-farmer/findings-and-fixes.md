# Findings and fixes

Ranked by severity. Every finding is **source-verified**; none is runtime-probed.

## F-34-1 (Medium) — Reopening keeps the reservation while resetting rounds

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/negotiation.ts#reopenNegotiationSession`
  (`:493-551`), reached from `src/farmbench/tools/registry/leases.ts:697`;
  acceptance test `#submitNegotiationOffer` (`:421-424`).
- Why: an accepted/countered response is a monotone threshold on the offer.
  `reopenNegotiationSession` returns `offers: []` and a fresh `maxRounds` but
  keeps `reservationPriceCents` (`session.reservationPriceCents ?? ...`,
  `:521-531`, `:542`). A caller can therefore repeatedly reopen a refused lease
  session and bisect the hidden reservation to the cent, contradicting the
  documented "reservation price stays hidden".
- Exact fix: on reopen, re-seed the reservation from the new `openedDay` (do not
  reuse the persisted value), e.g. always call `seededReservationPriceCents`
  with `openedDay: day`; or cap total offers across reopens for one
  counterparty/subject/year.
- Positive regression: after N reopens, offers bracketing the old value no
  longer converge on a single cent value.
- Negative regression: a normal single-session negotiation still accepts a
  crossing offer and settles within the band.
- Re-verified: `src/farmbench/engine/negotiation.ts:521-531` (persisted
  reservation reused), `:542` (returned on reopen), `:493-551` (reopen body),
  `:421-424` (monotone acceptance), `src/farmbench/tools/registry/leases.ts:697`
  (lease reopen exposure) (source-verified). Fix valid as written; the
  alternative (cap total offers across reopens) also covers the counter-quote
  channel in F-34-3.

## F-34-2 (Low) — Out-of-band settlement returns a generic code

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/tools/registry/advanced-systems.ts#settleNegotiatedSaleTool`
  (`:625-636`); `PRICE_OUT_OF_BAND` exists at
  `src/farmbench/tools/tool-codes.ts:373`.
- Why: the documented specific rejection code is not used; callers must parse
  a free-text `reason`.
- Exact fix: return `code: 'PRICE_OUT_OF_BAND'` (keep the `reason`/data) in the
  band-rejection branch.
- Positive regression: 0.1× and 10× agreed prices return `PRICE_OUT_OF_BAND`.
- Negative regression: an in-band agreed price still settles.
- Re-verified: `src/farmbench/tools/registry/advanced-systems.ts:625-636`
  returns `VALIDATION_ERROR`; `PRICE_OUT_OF_BAND` exists at
  `src/farmbench/tools/tool-codes.ts:373` (source-verified). Fix valid as
  written.

## F-34-3 (Low -> Medium) — Counter-quote converges toward the reservation

- Severity: Low (enhancement pass: Medium)
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/negotiation.ts#counterQuoteForRound`
  (`:256-276`).
- Why: `opening + (reservation - opening) * progress` leaks reservation
  information as rounds accumulate. Exact recovery is blocked only by the
  hidden opening noise, not by design of the counter formula.
- Exact fix: round the counter quote to a coarse bucket tied to the profile's
  spread, or derive it from the published concession schedule alone.
- Positive regression: counter quotes no longer bracket the reservation more
  tightly than the profile spread.
- Negative regression: counters still move in the counterparty's favour each
  round.
- Correction (enhancement pass): the "exact recovery is blocked only by the
  hidden opening noise" reason is wrong. The opening is an unknown term that
  cancels between two counter observations: `q_r = O + (R - O) * p_r` with
  `p_r = 1 - (1 - k)^(r-1)` known from the profile (`negotiation.ts:256-276`),
  so `R - O = (q3 - q2) / (p3 - p2)` and `R = q2 + (R - O) * (1 - p2)`. Even
  without the catalog `k`, three observations solve `O`, `R`, `k`. Recovery is
  exact up to rounding and needs no reopen, so severity is raised to Medium and
  this is a standalone inference channel, not just a convergence trend.
- Re-verified: `src/farmbench/engine/negotiation.ts:256-276` (formula),
  `:220-253` (opening), `:181-217` (reservation) (source-verified, source
  arithmetic).

## New findings (enhancement pass)

None. The projection allow-list, conflict classifier, reservation authority and
band check were re-read; the only additional gap found was the F-34-3
correction above. The engine-level caller `fairPriceCents` preference at
`negotiation.ts:396-399` is already covered as F108-02 in
agent-readiness-v6/negotiated-sale-and-lease-marketer and is not duplicated here.

## Counts

Critical 0, High 0, Medium 2 (was 1), Low 1 (was 2).

## Enhancement pass summary

| ID | Severity | Disposition | Reason |
| --- | --- | --- | --- |
| F-34-1 | Medium | Confirmed | Reopen reuses persisted reservation and resets offers/rounds (`negotiation.ts:521-531,542`). |
| F-34-2 | Low | Confirmed | Out-of-band settlement still returns generic `VALIDATION_ERROR` (`advanced-systems.ts:625-636`). |
| F-34-3 | Low -> Medium | Corrected | Opening noise does not bound recovery; the counter formula solves for the reservation exactly (up to rounding). |

Counts: confirmed 2, corrected 1, invalidated 0, new 0. Evidence class:
source-verified (F-34-3 is a source-arithmetic argument, not a live run).
Runtime not re-probed (seed 42, current ruleset, "standard diversified farm",
365 days).
