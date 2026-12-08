# Heat-dome-extreme farmer — agentic readiness audit

Audit of whether a **catalogued multi-day heat dome** works end-to-end through
FarmBench's public tool surface over a full 365-day season: trigger bands,
return intervals, impact bands, compounding and settlement.

Persona: an AI agent playing one seeded season, reading the climate/event
outlook, knowing the dome's trigger bands and return interval, and staging
planting so sensitive flowering windows avoid the heat. Edge = surviving and
exploiting the extreme, not fertility, irrigation hardware or marketing.

## Design references

- `lat.md/events-markets.md` — Events, Event magnitude and breadth.
- `lat.md/weather.md` — Daily weather, Climate regimes, Calibrated extremes.
- `lat.md/validity.md` — Publication gates, calibration bands.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — event/observation tools.

## Stage documents

| # | Stage | Document |
|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) |
| 2 | Catalog and probability | [02-catalog-and-probability.md](02-catalog-and-probability.md) |
| 3 | Trigger | [03-trigger.md](03-trigger.md) |
| 4 | Impact bands | [04-impact-bands.md](04-impact-bands.md) |
| 5 | Compounding | [05-compounding.md](05-compounding.md) |
| 6 | Settlement | [06-settlement.md](06-settlement.md) |
| 7 | Profit | [07-profit.md](07-profit.md) |

## Findings

Severity-ranked findings and exact file/symbol-level fixes are in
[findings-and-fixes.md](findings-and-fixes.md).
Verification method and limits: [verification.md](verification.md).

## Headline verdict

**Partially ready -> Partially ready (unchanged).** The dome is catalogued, has
a published return interval and a live seeded trigger, and its per-day
pollination loss reaches flowering yield. But the live trigger is a **single
32 °C day** (`HEAT_DOME_REQUIRED_HOT_DAYS = 1`) rather than the declared
35 °C × 5 July days, the event **re-arms every qualifying night** without
de-duplication, its `tMaxUpliftC` is never applied to weather, and the
observation surface can report `armed: false` while the engine has the dome
enabled. A planner can therefore neither trust the outlook nor meaningfully
steer around a multi-day event.

## Enhancement pass

Re-verified against current source: 8 confirmed, 2 corrected (H-06 scope,
H-10 citation/tolerance), 0 invalidated, 2 new (NEW-01 staged-warning gap,
NEW-02 `get_extreme_outlook` field mixing). The verdict is unchanged: every
original defect still reproduces, and the documented five-hot-day gate in
`lat.md/events-markets.md` strengthens H-01.
