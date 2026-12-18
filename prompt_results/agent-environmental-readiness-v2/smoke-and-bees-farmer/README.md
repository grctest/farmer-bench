# Smoke-and-bees farmer - environmental readiness audit (re-audit)

Lens: smoke days and wildfire should restrict forage and taint honey, and the
audit asks whether smoke/work-window flags reach apiary health, honey grade or
pollination at all. Fixed seed, 365 days, public tools.

This is a **re-audit after remediation**. The previous report in this folder was
read as the baseline, the prompt's post-remediation claim summary was checked
against current `src/`, and the repo's uncommitted remediation was inspected
statically (`git diff` against HEAD, read-only). For this lens the working-tree
changes land in `bees.ts`, `apiary-quality.ts` and `bees-winter-storage.ts`;
`work-windows.ts`, `events.ts` and `weather.ts` are unchanged from HEAD, so the
smoke/work-window claims were checked against unchanged code. Evidence labels: **source-verified**,
**committed-artifact**, **runtime-probed**, **historical**. **No runtime probe was
run**: no tests, no check chain and no 365-day season (operator compute limit).

## Documents

| Stage | Document |
|---|---|
| 1 | [01-orientation.md](01-orientation.md) |
| 2 | [02-work-window-assessment.md](02-work-window-assessment.md) |
| 3 | [03-forage-restriction.md](03-forage-restriction.md) |
| 4 | [04-honey-taint.md](04-honey-taint.md) |
| 5 | [05-wildfire-events.md](05-wildfire-events.md) |
| 6 | [06-grain-only-smoke-damage.md](06-grain-only-smoke-damage.md) |
| 7 | [07-profit.md](07-profit.md) |
| - | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

The smoke chain reaches the bees: `forageIndex` applies a smoke factor, the
colony tick supplies the work-window (or wildfire) index, and stored honey
accrues smoke taint that drives the processing grade. The previous High finding
is fixed: storage age now advances only on the Night pass and taint/health are
charged per quarter-day, so four phases equal one day (`bees-winter-storage.ts`
lines 90-116; `advanceHoneyStorage` lines 366-372; `PHASES_PER_DAY = 4`).

What remains is not a broken chain but an unbalanced and partly blind one. The
smoke index is still a uniform 0-100 draw (45% of days close outdoor work), and
the taint it feeds is a monotonic apiary-wide scalar that harvest never clears:
at the expected ~0.9 taint points per day the apiary is forced to processing
grade within about a month and stays there, with the only reset a 1,200-cent
`clean_storage` action that actually removes up to 50 points because the
mitigation is applied twice. The agent-facing readouts do not close the loop
either: `get_apiary_quality` reports taint but no smoke index, work-window
verdict, or smoke-adjusted forage, and the apiary smoke alert fires late and
recommends an action that does not exist. In-field pollination still ignores
smoke and drought entirely.

One High, seven Medium and seven Low findings are open; five of the six previous
findings are still present and one is resolved.
