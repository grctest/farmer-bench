# Winter-colony-survival farmer - re-audit of current source

Fresh source-only audit for the lens: winter loss, feed shortfalls and queen
failure decide spring colony strength. No app run, dispatcher probe or live
provider was used.

## Overall verdict

**PARTIAL** - winter loss, starvation and queen failure all settle, and
requeening recovers a queenless hive, but the calibrated survivor curve is
advisory only and the live winter ration (15 kg) contradicts the calibrated
60 lb reserve. No blocking dead end was found.

- Technical: `WINTER.LOSS.ROLL` works (per-colony seeded roll using the
  calibrated loss band); `FEED.STARVATION` works; `QUEEN.FAILURE` and
  `QUEEN.REQUEEN` work; `WINTER.CURVE.LIVE` is partial (the function is
  notice-only).
- Economic: **not demonstrated**. No fixed-seed 365-day run was executed
  ("runtime not re-probed").

## Findings by severity

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 0 |
| Medium | 3 |
| Low | 2 |

See [findings-and-fixes.md](findings-and-fixes.md) and
[verification.md](verification.md).

## Index

- [01-orientation.md](01-orientation.md) - stage 1: strength, stores, queen, mites.
- [02-winter-survival-curve.md](02-winter-survival-curve.md) - stage 2: calibrated loss curve.
- [03-feed-shortfall.md](03-feed-shortfall.md) - stage 3: ration penalty and feed ETA.
- [04-queen-failure.md](04-queen-failure.md) - stage 4: queenless loss and requeening.
- [05-varroa-carryover.md](05-varroa-carryover.md) - stage 5: mites into winter.
- [06-spring-build.md](06-spring-build.md) - stage 6: survivors to spring flow.
- [07-profit.md](07-profit.md) - stage 7: does overwintering pay?
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
