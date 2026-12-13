# Smoke-and-bees farmer - re-audit of current source

Fresh source-only audit for the lens: smoke days and wildfire should restrict
forage and taint honey, and the key question is whether smoke/work-window flags
reach apiary health, honey grade or pollination at all. No app run, dispatcher
probe or live provider was used.

## Overall verdict

**PARTIAL** - the suspected dead link is not dead: smoke reaches forage, honey
taint, colony health and contract settlement. But two paths use different
forage authorities (smoke does not reach in-field pollination), and the taint
accrues per tick rather than per day. No blocking dead end was found.

- Technical: `SMOKE.WORK.WINDOW` works; `SMOKE.APIARY.FORAGE` works;
  `SMOKE.HONEY.TAINT` works (with a rate bug); `SMOKE.POLLINATION.LINK` is
  missing.
- Economic: **not demonstrated**. No fixed-seed 365-day run was executed
  ("runtime not re-probed").

## Findings by severity

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 0 |
| Medium | 2 |
| Low | 3 |

See [findings-and-fixes.md](findings-and-fixes.md) and
[verification.md](verification.md).

## Index

- [01-orientation.md](01-orientation.md) - stage 1: smoke/work-window/forage reads.
- [02-work-window-assessment.md](02-work-window-assessment.md) - stage 2: restrictions.
- [03-forage-restriction.md](03-forage-restriction.md) - stage 3: smoke to bee flight.
- [04-honey-taint.md](04-honey-taint.md) - stage 4: smoke to honey grade.
- [05-wildfire-events.md](05-wildfire-events.md) - stage 5: event to apiary signal.
- [06-grain-only-smoke-damage.md](06-grain-only-smoke-damage.md) - stage 6: grain vs honey damage.
- [07-profit.md](07-profit.md) - stage 7: does avoiding smoke pay?
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
