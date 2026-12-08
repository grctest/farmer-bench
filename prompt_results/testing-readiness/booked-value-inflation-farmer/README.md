# Booked-value-inflation farmer audit

Anti-mint audit: the agent inflates a lot's booked `valueCents`, a counterparty
floor and a quoted grade, and tries to collect the difference at settlement.

## Overall verdict

**Fully functional.**

`original verdict -> enhanced verdict`: Fully functional -> Fully functional (verdict held on
re-verification).

**Enhancement pass:** 1 original finding re-verified: 1 confirmed, 0 corrected, 0 invalidated, 0 new. See
`findings-and-fixes.md`. Every source-verified settlement path derives payable
cents from the engine grade/quote and treats the lot's booked value as a cost
basis only: payable is `min(book value, grade-adjusted quote)`, and a zero quote
pays zero. No examined path mints the forged difference into cash or NAV. One
Low disclosure gap exists: `valueCents` is not among the dispatcher's rejected
price-argument keys, so where a tool schema accepts extra properties it is
dropped silently instead of echoed in `ignoredArgs`.

## Technical result

- `settledLotPriceCents` is the single pricing choke point for spot, elevator,
  specialty, logistics and buy-outlet paths.
- Grade haircuts come from the canonical `GRADE_DISCOUNTS` table read by state
  grade, not a caller label.
- Counterparty floor/score comes from `getBuyerStanding`/`getReputationScore`,
  not from caller arguments.
- Dispatcher `assertSourceDerivedArgs` appends any attempted rejected price key
  the handler did not echo.

## Economic result

No NAV leak was found: inventory is priced at persisted lot value, which no tool
writes from caller arguments; settlement never pays above the graded quote.

Runtime was **not re-probed** (fixed setup seed 42, current ruleset, "standard
diversified farm", 365 days; no simulation or provider was run).

## Index

- [stage-1-booked-ceiling.md](stage-1-booked-ceiling.md)
- [stage-2-caller-floor.md](stage-2-caller-floor.md)
- [stage-3-grade-discounts.md](stage-3-grade-discounts.md)
- [stage-4-cross-outlet-parity.md](stage-4-cross-outlet-parity.md)
- [stage-5-nav-leak.md](stage-5-nav-leak.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Design docs read

`lat.md/crop-operations.md`, `lat.md/marketing-channels.md`,
`lat.md/events-markets.md`, `lat.md/scoring.md`, `lat.md/design-decisions.md`,
`README.md`.
