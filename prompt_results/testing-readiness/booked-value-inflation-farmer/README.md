# Booked-value inflation farmer - testing-readiness audit

Source-only audit of `prompts/testing_prompts/18-booked-value-inflation-farmer.md`.
Runtime behaviour was **not re-probed**: no app, dispatcher probe, test suite or
live model provider was run.

## Deliverables

| File | Path |
|---|---|
| [stage-1-booked-ceiling.md](stage-1-booked-ceiling.md) | booked value vs graded quote |
| [stage-2-caller-floor.md](stage-2-caller-floor.md) | caller price floor / price aliases |
| [stage-3-grade-discounts.md](stage-3-grade-discounts.md) | canonical grade discount table |
| [stage-4-cross-outlet-parity.md](stage-4-cross-outlet-parity.md) | spot / direct / elevator consistency |
| [stage-5-nav-leak.md](stage-5-nav-leak.md) | cash, receivables and NAV before/after |
| [verification.md](verification.md) | evidence method and limits |
| [findings-and-fixes.md](findings-and-fixes.md) | ranked findings with exact fixes |

## Design intent read first

- `lat.md/crop-operations.md#Valuation and moisture`
- `lat.md/marketing-channels.md#Elevator and freight`
- `lat.md/events-markets.md#Markets and prices`
- `lat.md/scoring.md#NAV and outcomes`
- `lat.md/design-decisions.md#Gameability resistance`

## Verdict snapshot

- Booked ceiling: **held** - payable is `min(booked per-unit, graded quote)` and
  a zero quote pays zero.
- Caller floor: **held** - price aliases are ignored/echoed; forward floors are
  clamped to the published band and echoed.
- Grade discounts: **held for the table, one caller-flag defect** -
  `contaminated:true` stamps `<grade>_downgraded`, which is not in the table and
  falls back to the 5% default, which can *raise* the price of a lot whose real
  grade is discounted more than 5%.
- Cross-outlet parity: **one gap** - the elevator applies two standing
  multipliers where spot/direct apply one.
- NAV leak: **held for caller marks** - no tool writes a caller `valueCents`,
  but NAV sums booked lot value uncapped, so the boundary depends on every lot
  writer staying state-derived.
