# Stage 7 — Profit

## Intended behavior

`lat.md/scoring#NAV and outcomes` makes NAV the single source of truth, and `lat.md/agent-readiness#Final remediation pass` records that open residuals are confined to profitability floors/calibration, perennial horizon and fish data. For this persona the question is narrower: over a fixed-seed 365-day year, does screening feed hazards pay — i.e. do health/survival differences from refusing dangerous rations reach NAV — or are hazards cosmetic?

## Method for this stage

Two full seed-1 seasons through `createRun → createSession → invokeTool`, advancing all four phases each day (1,460 ticks each):
- **screen**: buy 20 swine, order clean `cattle-grain` every 10 days, feed 50 kg/day with no `moldRisk`, fill water, track condition.
- **hazard**: identical, but every feed passes `moldRisk:'moldy'` (364 feeds), driving health to 0.

## Observed result

| Run | Opening NAV | Closing NAV | Delta | Feeds | Health | Head | Condition |
|---|---|---|---|---|---|---|---|
| screen | 26,586,000¢ | 20,691,005¢ | **−5,894,995¢** | 364 clean | 100 | 12 | 5.00 |
| hazard | 26,586,000¢ | 20,767,844¢ | **−5,818,156¢** | 364 moldy | 0 | 12 | 4.92 |

## What is broken or missing now

- **FH-4 (High): feeding hazards is not punished — it scored slightly better.** The hazard-fed year beat the screening year by **76,839¢** despite health collapsing to 0. The difference is driven by accounting, not risk: `assessFeedHazard`'s `valueFactor: 0.4` debits less lot value into the herd reserve (`src/farmbench/tools/livestock/registry-livestock.ts:424-445`), and with no hazard-driven mortality or yield penalty (stage 3/4) there is no offsetting loss. Scoring has no hazard/health/survival bucket that would reward refusal (`src/farmbench/engine/scoring.ts#scoreFarmRun`, `computeNav`).
- **FH-8 (High): no profitability floor.** Both strategies finish ~$59k in the red, matching the cross-persona calibration residual in `lat.md/agent-readiness#Final remediation pass` and the v3 ration sibling. Screening cannot be shown to pay because neither branch clears fixed costs; this needs external economic data, not arbitrary constants.
- **No leading indicator of the hazard edge:** `get_profit_levers` / `visibleProfitOpportunities` (`src/farmbench/tools/registry/profit-levers.ts`, `src/farmbench/engine/profit-opportunities.ts`) do not list feed screening as a revenue or cost-saving lever, and `buildObservation` carries no hazard alert, so an agent has no scored reason to adopt the persona.
- The two runs converge on the same head count (12) and near-identical condition, so the health/survival channel the strategy depends on is not economically live.

## What works now

- The run is deterministic and the loop completes: both seasons advanced 1,460 ticks, orders delivered, feed/water/condition tools mutated real state, and NAV settled through `scoreFarmRun` without invariant failures.
- `mycotoxinSuspect` grade downgrades do reach cash on the **sale** path (`src/farmbench/tools/registry/logistics.ts:918-919`), so contaminated *grain sold* is priced lower even though contaminated *grain fed* is not.

## Exact fixes

1. Add a hazard/health/survival term to settlement: make health reach mortality (stage 4 fix) and add a `healthPct`/`conditionScore` multiplier to saleable output or a NAV debit for chronic hazard exposure, so a never-poisoned herd can outscore a poisoned one (`src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/livestock-tick.ts:770-783`).
2. Correct the perverse `valueFactor` incentive: an 0.4 value factor discounting feed cost must not be a net benefit when the hazard carries no health/mortality consequence; book the avoided loss (mortality, dumped milk, replacement cost) against it.
3. Add a "feed-safety screening" lever to `get_profit_levers` / `visibleProfitOpportunities` with prerequisite tools, once the above hazard economics are live.
4. Supply external fixed-cost/yield calibration so at least one seed-1 strategy is profitable (FH-8); this is a product/data decision, not a code constant.
