# Cash bid and weight-class advice farmer — agent-readiness audit (v2)

Lens: noisy cash bids and sell/wait weight-class advice are read-only signals an
agent must interpret into a real sale. Persona: an AI agent playing a fixed-seed
(`--seed 1`) 365-day season through the public tool surface, no live model
provider.

**Verdict: NOT READY.** The sale and processing primitives behind the signals are
live, but the signal layer itself is advisory-only with no settlement consumer,
the cash bid is unexecutable noise around a quote the agent can already read
authoritatively, the weight advice points at an outlet whose argument vocabulary
rejects the advice's own `species` value, and the Night limit executor carries
run-invalidating defects (length-derived duplicate ids, unnamed-lot fallback,
partial-fill deletion) plus a friction asymmetry that pays a limit fill more than
the equivalent spot sale. No committed artifact demonstrates a limit fill.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Observation exposes report *presence* and rhythm alerts, not cash bids or weight advice; `manage_markets` is the only reader and is not named by the observation. |
| 2 | Bid generation | [02-bid-generation.md](02-bid-generation.md) | `cashBidCents` is a deterministic ±2% draw around the close or lot quote, addressed by day only; it is never honoured at settlement. |
| 3 | Weight-class advice | [03-weight-class-advice.md](03-weight-class-advice.md) | Thresholds are real (wait/finish/sell), but they sit 5–14% below the engine's own market weights and only cover cattle/hog. |
| 4 | Signal interpretation | [04-signal-interpretation.md](04-signal-interpretation.md) | No combined decision object; the bid's `crop` cannot sell an aliased lot and the weight's `species` cannot be forwarded to its own enabling tool. |
| 5 | Manage-markets route | [05-manage-markets-route.md](05-manage-markets-route.md) | `enable`/`calendar`/`bid`/`weight` routes exist and validate, but `enable` is a no-op in sessions and bid/weight mutate nothing by design. |
| 6 | Intent versus settlement | [06-intent-versus-settlement.md](06-intent-versus-settlement.md) | `place_limit_order` is intent-only and `settleLimitOrdersNight` is a real Night executor — with id, lot-selection, partial-fill and year-anchor defects. |
| 7 | Caller-price rejection | [07-caller-price-rejection.md](07-caller-price-rejection.md) | Spot/elevator paths reject or echo caller prices; `place_limit_order` silently ignores schema-advertised `priceCentsPerBu`, `dueDay` and `dueYearIndex`. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Fills post cash and buyer standing, processing pays a receivable, reports move quotes — but the committed `limit_order_fill` scenario only places an order, and no artifact covers bids, weight advice or report days. |

See [findings-and-fixes.md](findings-and-fixes.md) for the severity-ranked
findings and file/symbol-level fixes.

## Evidence labels

- **source-verified** — read in this checkout (file/symbol cited).
- **runtime-probed** — executed in this session with seed `1` through in-memory
  `createRun`/`createSession`/`invokeTool` or pure helper calls; no files written.
- **committed-artifact** — checked-in reference JSON.
- **doc-claimed** — stated by `lat.md`/`README.md`.

## Method and limits

The operator forbade running the test suite and full-season runs for compute
reasons, so this audit did not run `bun test` or a 365-day simulation. Evidence is
source tracing plus the fixed-seed probes quoted in the stage docs (each probe is
a few tool calls or pure helper calls, seed `1`). The design docs read were the
lens-relevant non-test `lat.md` files (`events-markets`, `tool-catalog`,
`cli-and-operations`, `marketing-channels`, `finance`, `finance-night`,
`simulation`, `tools`, `tool-domains`, `scoring`, `design-decisions`, `livestock`,
`crops`, `information-programs`, `state-model`, `error-model`, plus `README.md`),
with the remaining `lat.md` pages cross-checked for market/limit/weight
references. No `plans/`, `deferred/`, `lat.md/tests/**` or `lat.md/.cache/**`
content was read.
