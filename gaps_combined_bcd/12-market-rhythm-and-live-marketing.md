# 12 — Market rhythm: report days, bid cadence, and live-weight marketing

**Priority: P1** · Merged from: gaps_d/10 (minus carcass grading/grid, per exclusion 14)

Markets move on smooth seasonal paths with seeded noise, unscheduled events, supply
shocks, and NPC competitors. Missing is the market's *calendar*: scheduled information
releases that spike volatility on known days, and cash bids that refresh rather than glide.
On the livestock side, animals sell by species product without live-weight marketing
classes — when to sell a feeder at 600 lb vs 800 lb is a real arithmetic-heavy decision
that is currently unreachable. Carcass grids and grading are excluded: live animals go to
the abattoir; only eggs are non-alive on-farm.

## Why it matters

- **Timed anticipation**: agents must read a market calendar, decide hedge/sell/wait
  *before* a report, and live with the outcome — planning under scheduled uncertainty is
  distinct from reacting to random shocks, and stresses calendar use and memory.
- **Bid literacy**: living bids force frequent small marketing decisions instead of one
  annual sale — does a model sustain a marketing cadence over 365 days?
- **Weight-target math**: gain-vs-price-curve, barn space, and feed-cost arithmetic is
  exactly the numeric reasoning benchmarks care about.

## What exists today (do not rebuild)

- Seasonal + noise price paths; spot sales against lots; delivery windows and miss
  penalties (`lat.md/events-markets.md` §Markets and prices).
- Forward contracts with premiums/shortfalls/default; calibrated HTA lock/roll/shortfall
  and basis fee bands (`lat.md/marketing-channels.md` §Forward contracts and collections).
- Options, futures margin, negotiation sessions (`lat.md/enterprise-economics.md` §Options
  and negotiation).
- Staged/revealed events with severity and magnitude caps; supply shocks; competitors
  (`lat.md/events-markets.md` §Events, §Supply shocks and competitors).
- Marketing plans and forecast submissions scored later
  (`lat.md/marketing-channels.md` §Marketing plans).
- Livestock auction bid spread and fees; processor delivery slots and daily capacity;
  sale gates (`lat.md/livestock-systems.md` §Movement, processing, and reportables).

## What to build

### Scheduled market information events

- `market-reports.json` catalog: report id, annual/seasonal day, expected volatility band,
  affected products (WASDE-style supply/demand, crop-progress, slaughter/stock classes).
  Deterministic calendar dates, cited or provisional.
- A report day stages a `market_report` event through the existing lifecycle; on reveal, a
  bounded price step plus spread widening draws on a new `markets.report` stream. Agents
  face a *timed* information decision: position before the report, or wait out the noise.
- `get_market_calendar` lists upcoming reports and last-report outcomes.

### Cash-bid cadence

Elevator/processor bids refresh on a morning cadence with seeded basis moves rather than
one smooth path; the agent reads living bids in market views (respecting observability
levels). Basis itself is already priced in the calibrated fee bands — this exposes it as
a daily readable series the agent can time against.

### Live-weight livestock marketing

- `marketClass` on livestock sales: weight bands (e.g., sell feeders at 600 vs 800 lb),
  frame/condition discounts on live sales. A grade-to-price adjustment table lives in the
  catalog; weights come from the growth curves that already exist.
- The weight-gain-vs-price-curve-vs-feed-cost-vs-barn-space decision is the target: the
  agent picks a target weight and a sale week.
- Optional forward live-stock contracts with delivery weight specs, beside grain forwards
  (`lat.md/marketing-channels.md` §Forward contracts and collections) — live delivery to
  the processor, never carcass terms.

### Exploit and validity interaction

Report-day steps are bounded and must not beat baselines — add a report-step exploit probe
beside the existing bots, and calibrate post-report distributions as a band
(`lat.md/validity.md` §Calibration and performance).

## Out of scope here

Carcass grading, grid/carcass-merit premiums, dressing percentage, cut-and-wrap, offal
by-products (excluded — abattoir-side); dealer tendering/bids for inputs and basis/carry
*execution* strategy workbenches (excluded with the business rhythm); direct-market
routes (excluded).

## First slice

1. One report class (quarterly supply/demand) with a calendar, a staged reveal, and a
   bounded price step.
2. Morning bid refresh on one elevator buyer.
3. Weight-band classes on one feeder sale path with a condition discount.
4. A persona: "position before the quarterly report, then market the calf crop at target
   weight."

## Agent test

"A quarterly report lands in six days; you hold 40k bu unhedged and 60 calves near 600 lb
with cheap corn. Hedge or wait? Sell the calves now, grow them to 800 lb, or lock a
forward weight contract? Live with the outcome against the calendar."

## Acceptance criteria

- Report days are deterministic by seed and calendar; their price steps are bounded and
  cannot be arbitraged risk-free (exploit probe green).
- Bid refresh changes only the *presentation and timing* of existing price paths for
  non-report days — day-over-day continuity preserved.
- Weight classes price from existing growth-curve weights; no new animal physics.
- Forecast-submission scoring gains a scheduled-news dimension without changing the
  scoring policy version.
- Standard runs without market-report scenarios enabled are bit-identical.

## lat.md anchors to reuse

| Anchor | Why |
|---|---|
| `lat.md/events-markets.md` §Events | Staged/revealed lifecycle to host report days |
| `lat.md/events-markets.md` §Supply shocks and competitors | Precedent for bounded price multipliers |
| `lat.md/marketing-channels.md` §Forward contracts and collections | Where basis bands, HTA, and live forwards settle |
| `lat.md/marketing-channels.md` §Elevator and freight | Buyer alternatives and bid presentation |
| `lat.md/livestock-systems.md` §Movement, processing, and reportables | Auction/processor capacity to hang weight classes on |
| `lat.md/validity.md` §Exploits, metamorphic, and counterfactual | Report-step probe pattern |

**Absence check** (from gaps_d/10): `rg '(WASDE|usdaReport|reportDay|scheduledReport|priceReport)' src` → no hits; re-run before implementation.
