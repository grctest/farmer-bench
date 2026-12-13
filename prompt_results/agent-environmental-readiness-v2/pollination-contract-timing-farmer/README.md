# Pollination-contract-timing farmer - re-audit of current source

Fresh source-only audit for the lens: rental windows and actual crop flowering
must align or settlement collapses to a booking fee. No app run, dispatcher
probe or live provider was used.

## Overall verdict

**PARTIAL** - offers are GDD-projected to the flowering window, settlement is
flowering-gated and once-keyed, and the booking-fee fallback applies. But
acceptance relocates hives for free, offer ids churn with the weather
projection, the fallback offer cannot deliver, and the reported "bloom days"
counts ticks. No blocking dead end was found.

- Technical: `OFFER.GDD` works (window = 0.5-0.7 of GDD target = the
  flowering stage); `SETTLE.FLOWERING` works; `BOOKING.FALLBACK` works;
  `ACCEPT.FREE.MOVE` is a gap.
- Economic: **not demonstrated**. No fixed-seed 365-day run was executed
  ("runtime not re-probed").

## Findings by severity

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 0 |
| Medium | 5 |
| Low | 3 |

See [findings-and-fixes.md](findings-and-fixes.md) and
[verification.md](verification.md).

## Index

- [01-orientation.md](01-orientation.md) - stage 1: offers, contracts, field bloom reads.
- [02-offer-generation.md](02-offer-generation.md) - stage 2: real timing and window source.
- [03-acceptance.md](03-acceptance.md) - stage 3: live contract tracking.
- [04-timing-alignment.md](04-timing-alignment.md) - stage 4: rental window vs flowering.
- [05-settlement.md](05-settlement.md) - stage 5: aligned flowering pays.
- [06-booking-fee-fallback.md](06-booking-fee-fallback.md) - stage 6: misalignment collapses.
- [07-profit.md](07-profit.md) - stage 7: does timing pay?
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
