# Mite-seasonality farmer - re-audit of current source

Fresh source-only audit for the lens: Varroa pressure should track warm
brood-rearing months, and mite growth should be seasonal rather than a flat
constant. No app run, dispatcher probe or live provider was used.

## Overall verdict

**PARTIAL** - mite growth is genuinely seasonal (a warm-brood bell curve plus a
thermal term and a winter floor), treatment reduces mites and imposes a real
withdrawal, and forced treatment condemns honey and docks standing. But the
treatment window does not suppress mite growth while it runs, the seasonal
constant's day basis is undocumented, and the threshold forecast is a stub. No
blocking dead end was found.

- Technical: `MITE.SEASONAL.GROWTH` works (caller multiplies by
  `varroaSeasonFactor * MITE_SEASONAL_GAIN`); `MITE.TREAT` works with a
  caveat; `MITE.FORCED` works; `MITE.FORECAST` is missing.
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

- [01-orientation.md](01-orientation.md) - stage 1: mite load, season, windows.
- [02-mite-growth.md](02-mite-growth.md) - stage 2: seasonal vs flat growth.
- [03-treatment.md](03-treatment.md) - stage 3: efficacy and withdrawal.
- [04-forced-treatment.md](04-forced-treatment.md) - stage 4: condemnation and standing.
- [05-colony-impact.md](05-colony-impact.md) - stage 5: health, honey, winter loss.
- [06-sale.md](06-sale.md) - stage 6: condemned lots and clean honey.
- [07-profit.md](07-profit.md) - stage 7: does timing pay?
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
