# Gap 10 — Market information rhythm and livestock marketing classes

**Priority: P1** · Kind: commerce & information

Markets in FarmBench move on smooth seasonal paths with seeded noise, staged events,
supply shocks, and NPC competitors; agents hedge with forwards, HTAs, options, and
negotiation, and can submit marketing plans and price forecasts. What is missing is the
*calendar* of the real market — scheduled information releases that spike volatility on known
days — and the *class structure* of livestock marketing (weight targets, carcass merit,
grid premiums). Verified absent: no `WASDE`/`usdaReport`/`reportDay`/`scheduledReport`
handlers; livestock sales price by species product without grade/grid classes.

## What exists today (do not rebuild)

- Seasonal + noise price paths, spot sales against lots, delivery windows
  (`lat.md/events-markets.md` §Markets and prices).
- Forward contracts with premiums/shortfall/default risk, calibrated HTA lock/roll/shortfall
  and basis fee bands (`lat.md/marketing-channels.md` §Forward contracts and collections).
- Options with premium/margin/intrinsic-time value; negotiation sessions with seeded
  reservation prices (`lat.md/enterprise-economics.md` §Options and negotiation).
- Events staged/revealed with severity magnitude; supply shocks ration inputs; competitor
  arena (`lat.md/events-markets.md` §Events, §Supply shocks and competitors).
- Marketing plans and forecast submissions scored for later error analysis
  (`lat.md/marketing-channels.md` §Marketing plans).
- Advice sources and rumours with reliability (`lat.md/information-programs.md` §Advice and
  rumours); subscriptions reduce noise (`lat.md/information-programs.md` §Sensors and
  subscriptions).
- Livestock auction with bid spread and fees, processor delivery slots and daily capacity,
  sale gates (withdrawal, standstill) (`lat.md/livestock-systems.md` §Movement, processing,
  and reportables).
- Elevator buyer alternatives, queues, grade discount tables
  (`lat.md/marketing-channels.md` §Elevator and freight).

## What is missing

1. **Scheduled market information events.** Report days (WASDE-type supply/demand,
   crop progress, livestock slaughter/stock reports) are known calendar dates that widen
   spreads, jump mid-range prices, and create "position before the report" decisions. Today
   only unscheduled `rollEvents` and supply shocks exist
   (`lat.md/events-markets.md` §Events, §Supply shocks) — agents never face a *timed*
   information decision.
2. **Cash-bid cadence.** Elevator/processor bids that refresh (e.g. morning bids, basis
   moves) rather than one smooth path — basis is priced in fee bands but not quoted as a
   living market the agent must read each day (`lat.md/marketing-channels.md` §Forward
   contracts and collections).
3. **Livestock marketing classes.** Sales price by product (e.g. `meat-chicken` per lb,
   spent hens per head) without: target-weight marketing (sell feeders at 600 lb vs 800 lb),
   frame/condition discounts, grid/carcass-merit premiums for quality, or forward livestock
   contracts with delivery weight specs. Auction exists as a channel, not as a class-based
   pricing system (`lat.md/livestock-systems.md` §Movement, processing, and reportables).
4. **Report-day risk tools interaction.** Margin-call behavior around volatile days
   (futures margin exists — `lat.md/events-markets.md` §Contracts and futures) is never
   stressed by calendar volatility; options/forwards cannot be exercised against a known
   upcoming shock.
5. **Positioning evidence for validity.** Forecast submissions exist
   (`lat.md/marketing-channels.md` §Marketing plans), but without timed information events
   there is no way to measure whether agents anticipate scheduled news — a missed dimension
   of "information handling" evaluation.

## Why this matters for agentic evaluation

- **Timed anticipation**: agents must read a market calendar, decide hedge/sell/wait before
  a report, and live with the outcome — planning under *scheduled* uncertainty is distinct
  from reacting to random shocks and stresses calendar use and memory
  (`lat.md/agent-memory.md`).
- **Basis and bid literacy**: living bids force frequent, small marketing decisions instead
  of one annual sale — measures whether models sustain a marketing cadence over 365 days.
- **Class-based livestock math**: weight-target and grid decisions are arithmetic-heavy,
  multi-constraint choices (barn space, feed cost, weight gain vs price curve) that exercise
  exactly the numeric reasoning benchmarks care about.

## Implementation sketch

- **Calendar catalog**: `market-reports.json` — report id, annual/seasonal days, expected
  volatility band, affected products; cited/provisional per
  `lat.md/catalog-domains.md` §Registers.
- **Event staging**: reuse the staged/revealed event lifecycle — a report day stages a
  `market_report` event; on reveal, a bounded price step + spread widening draws from a new
  `markets.report` RNG stream (`lat.md/events-markets.md` §Events,
  `lat.md/simulation.md` §Determinism).
- **Observation**: `get_market_calendar` tool listing upcoming reports and last-report
  outcomes; bid refresh visible in market reads (respect observability levels —
  `lat.md/providers.md` §Fidelity and perturbation).
- **Livestock classes**: extend sale handlers with `marketClass` (weight band/frame) and a
  grade→price adjustment table; grid premium as a post-slaughter draw on a
  `livestock.processing` stream; optional forward livestock contract type beside grain
  forwards (`lat.md/marketing-channels.md` §Forward contracts and collections).
- **Scoring**: all effects ledger-posted; verify exploit-bot neutrality (report-step games
  must not beat baselines — `lat.md/validity.md` §Exploits) and calibration bands for
  post-report distributions (`lat.md/validity.md` §Calibration and performance).

## Lat.md anchors to reuse

| Anchor | Why |
|---|---|
| `lat.md/events-markets.md` §Events | Staged/revealed lifecycle to host report days |
| `lat.md/events-markets.md` §Supply shocks and competitors | Precedent for bounded price multipliers |
| `lat.md/marketing-channels.md` §Forward contracts and collections | Where basis/HTA fee bands and settlement live |
| `lat.md/enterprise-economics.md` §Options and negotiation | Hedge instruments to stress on report days |
| `lat.md/information-programs.md` §Advice and rumours | Information reliability framework for report readings |
| `lat.md/livestock-systems.md` §Movement, processing, and reportables | Auction/processor capacity to hang class pricing on |

**Absence check**: `rg '(WASDE|usdaReport|reportDay|scheduledReport|priceReport)' src/*.ts` → no hits; market paths are continuous seasonal + noise.
