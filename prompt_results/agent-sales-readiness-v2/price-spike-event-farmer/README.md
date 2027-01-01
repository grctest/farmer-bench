# The price-spike-event farmer — sales readiness audit

Audit of `prompts/sales-prompts/04-price-spike-event-farmer.md` against the
current tree (2026-12-28). Scope is one narrow sales lens: whether a seeded
`price_spike` event bumps an evening close and changes realized sale proceeds
through the public tool surface over a full 365-day season.

## Verdict (2026-12-31 — post-implementation)

**Enforced end-to-end.** All eight findings in
[findings-and-fixes.md](findings-and-fixes.md) are implemented and verified.
A seeded `price_spike` now opens on a deterministic day (or a
`priceSpikeScenario` arm path on seed 1), bumps the close by a real `1.32×`,
lifts the harvested-lot book cap so the spiked quote reaches cash, clears the
quote at `expiresAtTick` instead of leaking it, publishes its window and
enabling tools on the observation/quote surfaces, and `get_events` accepts its
documented `action` modes and returns one `{ events, count }` shape. Fresh
evidence: `probes/probe-price-spike-fixed.seed1.out` and
`tests/unit/agent-sales-readiness-v2-price-spike-event-farmer.test.ts`.

## Original audit verdict (2026-12-28)

**Reachable but distorted.** The price-spike mechanic is live and fully wired
end-to-end when the event is present: `createEventSystem` persists the event,
`createMarketSystem` applies a real `1.32×` bump, the bumped close is recorded,
`get_spot_quote` reports it, `sell_spot` rejects caller prices and settles cash
against the engine quote, and buyer reputation moves. It is **not** a clean
event-timing edge in the default `--seed 1` season, for three reasons:
`--seed 1` rolls no natural `price_spike` in year 0 (or years 1–2); normal
harvested lots are capped by their booked value on the `sell_spot` path so the
1.32× bump barely reaches cash there (the elevator outlet is uncapped); and the
spiked close leaks past `expiresAtTick`, settling an extra day of sales at the
expired price (a natural roll on seed 7 confirms the same leak).

## Stage results

| Stage | Document | Result | Worst evidence |
|---|---|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) | mostly works; `get_events action=summary` unreachable | runtime-probed |
| 2. Event rolling | [02-event-rolling.md](02-event-rolling.md) | works; seed 1 rolls none naturally | runtime-probed + derived draw |
| 3. Event magnitude | [03-event-magnitude.md](03-event-magnitude.md) | works (1.32×, ceiling 1.5) | runtime-probed |
| 4. Close update | [04-close-update.md](04-close-update.md) | works with a stale-close expiry defect | runtime-probed |
| 5. Market wiring | [05-market-wiring.md](05-market-wiring.md) | quote wired; book-value cap suppresses proceeds | runtime-probed |
| 6. Sale decision | [06-sale-decision.md](06-sale-decision.md) | works in the evening window; phase/window mismatch | runtime-probed |
| 7. Caller-price rejection | [07-caller-price-rejection.md](07-caller-price-rejection.md) | works (`CALLER_PRICING_IGNORED`) | runtime-probed |
| 8. Settlement & evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | cash real; NAV does not gain; post-expiry cash leak | runtime-probed |

Severity-ranked defects and exact fixes are in
[findings-and-fixes.md](findings-and-fixes.md). Source-anchor and probe
verification is in [verification.md](verification.md).

## Evidence classes

- `doc-verified` — read the cited `lat.md` section.
- `source-verified` — traced the symbol and its live caller chain in current `src/`.
- `runtime-probed` — fixed-seed dispatcher probe under `probes/` (seed 1 unless named).
- `derived` — deterministic RNG draw or arithmetic from a published constant.

## Probes

All probes are standalone `bun` scripts; they assert nothing and print observed state.

| Probe | Output | What it shows |
|---|---|---|
| `probes/probe-event-roll.seed1.ts` | `probes/probe-event-roll.seed1.out` | seed 1 has 0 natural price_spike draws over 3 years; seeds 7/9/13/16/... do roll |
| `probes/probe-price-spike-armed.seed1.ts` | `probes/probe-price-spike-armed.seed1.out` | armed day-3 spike observed; sale attempted in afternoon returns `PHASE_NOT_ALLOWED` |
| `probes/probe-price-spike-loop.seed1.ts` | `probes/probe-price-spike-loop.seed1.out` | armed day-3 spike: observation, quote, caller-price rejection, sale, standing, close |
| `probes/probe-price-spike-expiry.seed1.ts` | `probes/probe-price-spike-expiry.seed1.out` | expiry at tick 12; stale spiked close still settles 609 on day 4 |
| `probes/probe-book-cap.ts` | `probes/probe-book-cap.out` | real corn lot book 460 vs spiked market 605 → engine quote 460 |
| `probes/probe-natural-roll.seed7.ts` | `probes/probe-natural-roll.seed7.out` | contrast: natural seed-7 spike (day 24 night) and the same expiry leak |
| `probes/probe-price-spike-fixed.seed1.ts` | `probes/probe-price-spike-fixed.seed1.out` | post-fix: seed-1 `priceSpikeScenario` arm, 1.32× close, book cap lifted (460→605), expiry resets to base, event flags/`enablingTools` published |

## Method

- Docs: root `README.md` and the non-test `lat.md` docs, with the event, market,
  weather, simulation, scoring, state and finance pages read in full
  (`events-markets.md`, `marketing-channels.md`, `weather.md`, `simulation.md`,
  `scoring.md`, `state-model.md`, `finance.md`, `tool-catalog.md`).
- No live model provider was invoked. The full 365-day session loop was driven
  directly through `createSession` / `invokeTool` with `seed: '1'`.
- The full-year 365-day dispatcher loop timed out in this container
  (`createRun` alone ~33 s; normal days ~0.3 s, one day ~28 s), so the natural-roll
  question for seed 1 is proven with the exact `createEventSystem` draw
  (`probes/probe-event-roll.seed1.ts`) and the sale loop is probed with the
  legal `arm_disaster_campaign` staging path instead.
