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

## F-34-3 (Low) — Counter-quote converges toward the reservation

- Severity: Low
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

## Counts

Critical 0, High 0, Medium 1, Low 2.
