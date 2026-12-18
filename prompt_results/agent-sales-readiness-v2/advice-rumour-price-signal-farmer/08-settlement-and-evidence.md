# Stage 8 — Settlement and evidence

**Question:** does a fixed-seed 365-day year show the information advantage
landing in cash, receivables, NAV or buyer standing, or is the advice layer
cosmetic?

**Verdict: REAL BUT BOUNDED TO CASH, AND NOT PROVEN AT YEAR SCALE.** The only
settlement channel is the ±1% spot multiplier (plus the basis/HTA contract rails);
there is no receivable, NAV bucket or standing effect. The only year-scale
artifact attached to this persona is a market-price proxy lens, not an advice run.

## What the docs promise

`lat.md/scoring.md` (NAV and outcomes) defines NAV as the score with both holding
and forced bases; `lat.md/information-programs.md` says advice turns uncertainty
into decisions; `lat.md/validity-evidence.md` says the 120 published lenses each
have a paired fixed-seed counterfactual, all recorded on seed 3.

## What the code settles

- Cash only. `sellSpotLot` posts `cash`/`crop_sales` and the advice memo
  (`src/farmbench/engine/markets.ts:1088–1093`); the multiplier is applied before
  settlement (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:701–719`).
  There is no receivable leg and no advice-specific NAV bucket in
  `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown`.
- Standing: every delivered signal and contract decision carries
  `standingEffect: 'none'` (`market-advice.ts:411, 564, 599, 645–651`), and
  buying advice never calls `adjustReputation`. A sale still moves buyer standing
  through `recordBuyerSale` (`markets-tool-sell-spot.ts:786–790`), exactly as any
  sale would.
- Knowledge flags: `attend_event` grants permanent flags
  (`src/farmbench/tools/registry/info-events.ts:63–116`) whose only engine
  consumer is advice fidelity via `adjustedRiskRate` (`info-advice.ts:560–569`);
  they do not adjust field risk.

## The economics

At the 100 bps cap, one read can move at most 1% of the sale notional. The seed-1
probe measured a mean multiplier of 1.00435 for `market_analyst` (0.435% expected)
and a guaranteed 1.01 for `crop_consultant`/`equipment_dealer`. A 50,000-cent
analyst read therefore needs about 11.5M cents of sale notional to break even in
expectation (5M at the cap), before the 20 bps fee and 5 bps slippage
(`src/farmbench/engine/transaction-friction.ts#spotSaleFrictionCents`). The
`market_news` subscription (24,000 cents/year, noise 0.65, lag −1, fee waiver;
`src/farmbench/engine/info-subscriptions.ts:32–45`) improves that, but the edge
stays a bounded rebate rather than a timing forecast.

## Year-scale evidence is a proxy

The V6 persona lane named after this prompt is:

```
marketLens('advice-rumour-price-signal-farmer', 'market.corn price', 525, 310,
  ['verified-signal', 'rumour'])
```

(`src/farmbench/runner/lifecycle-drivers-environmental.ts:1161–1167`; `marketLens`
is defined at 718–744). It stocks one corn lot, sets the corn price to 525 on the
careful arm and 310 on the control arm, and runs the standard sale steps. It never
calls `get_advice`, never reads a rumour and never attaches a `signalRef`. The
committed artifact records `seed: 3`, `deltaCents: 16452`, `pass: true`
(`docs/reference/scripted-year-baseline.json`, lens
`advice-rumour-price-signal-farmer`). The delta is the price transform, not an
information advantage.

No scripted driver or persona buys advice: `grep` over `src/farmbench/runner`
finds no `get_advice` call, and the scripted reference year has no advice
purchases. `lat.md/validity-evidence.md` records the three committed reference
seeds as unprofitable (−23,045,970 / −27,508,202 / −16,597,981 cents profit).

## What works

- A delivered signal really changes an executed sale and posts cash (seed-1
  dispatcher probe, stage 6).
- The cap is enforced server-side and cannot be raised by a caller.
- Advice leaves no phantom receivable or NAV credit; standing is explicitly
  untouched.

## What is broken or missing for an AI agent

- No evidence that the advice layer changes a 365-day outcome; the persona's
  counterfactual is a price proxy.
- No track record: rumour `trackRecord` is `not-recorded`, and advice outcomes
  are matched only by topic from unrelated forecast submissions
  (`src/farmbench/engine/observe.ts:4181–4183`).
- The expected edge exists only if the agent does not correct the published bias;
  a rational correction leaves a zero-mean mark with positive costs.

## Fixes

- Add a scripted advice year (buy, wait for delivery, sell with and without the
  signal on the same lot/day) to the reference set, so the persona has a real
  settled delta.
- Persist a per-source track record (claims, resolved outcomes, hit rate) and
  publish it beside accuracy.
- Bias-correct the signal before the sale multiplier, or publish the corrected
  value as the decision input.
- Keep the hard cap; do not widen it to manufacture a profitable year.

Related findings: F3, F8.
