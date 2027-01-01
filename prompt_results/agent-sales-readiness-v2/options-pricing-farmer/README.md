# Prompt: The options-pricing farmer

Audit of `prompts/sales-prompts/11-options-pricing-farmer.md` under the narrow sales/valuation lens: flat catalog premium versus intrinsic plus square-root time value, nightly marks, and short-option margin calls through the public tool surface over a full 365-day season.

- Audit date: 2026-12-28
- Seed: `1` (fixed-seed dispatcher probe; no live model provider invoked)
- Evidence classes: `source-verified`, `runtime-dispatcher-probed`, `helper-probed`
- Probe: embedded in [verification.md](verification.md) (Seed-1 probe evidence)

## Verdict

**Ready — all five audit findings are implemented and verified (2026-12-31).** The pre-trade quote surface is reachable and returns the same engine premium `open_option` charges (F-01), the quote and nightly mark share one stored time-value base and listed term so the entry mark equals the entry premium (F-02), short-option maintenance calls move in the adverse direction for both calls and puts (F-03), open option positions and their margin state stay in the default observation (F-04), and accepted option arguments are honoured or rejected at the schema (F-05). The full option open / nightly mark / short-option margin call / expiry settlement / ledger loop remains live and balanced.

### Original audit verdict (2026-12-28, retained as evidence)

**Partially ready — the core option open / nightly mark / short-option margin call / expiry settlement loop is live, exposed and settles balanced cash and NAV, but the pre-trade quote surface is unreachable (F-01), the quote and mark use different time-value bases (F-02), short-put margin calls are direction-blind (F-03), the default observation prunes open option positions (F-04), and two accepted option arguments are silently ignored (F-05).**

- Live path verified end-to-end on seed 1: `open_option` and `settle_option` mutate real state, post balanced ledger entries, charge exchange fees, mark nightly against the engine close, call short margin nightly, and auto-settle at expiry.
- A full 365-day seed-1 year produced 19 option ledger postings, 10 `OPTION_MARGIN_CALL` postings, one `OPTION_AUTO_SETTLED` exercise, a balanced ledger, final margin 0 and a real NAV lift over the open marks.
- The "named suspect seam" is **not** a flat premium: live callers pass the engine close and days remaining into `optionPremiumCentsPerUnit`, which computes intrinsic plus a square-root time value and floors at the catalog rate (63c/unit vs 16c catalog floor in the probe).
- Two valuation seams still need fixes: the quote's time value uses the catalog floor and a synthetic 365-day term, while the persisted mark uses the full premium and the real term, so a position marks above its own entry premium immediately (F-02); and `optionMarginCallCents` uses underlying price for puts too, so a short put is called as it moves out of the money and never called as it deepens in the money (F-03).

## Stage results

| Stage | Result | Evidence |
|---|---|---|
| [01 Orientation](01-orientation.md) | Partially working — contracts/strikes/calendar expiry exposed; live quote + run-day expiry unreachable | probe `OPENING`, `CONTRACTS_NO_ARGS`, `CONTRACTS_ARG_TRY`, `OBSERVATION_ORIENTATION`, F-01 |
| [02 Premium](02-premium.md) | Works at open — intrinsic + sqrt time from engine close, floored at catalog | probe `OPEN_LONG`, `OPEN_SHORT`, F-01/F-02 |
| [03 Time value](03-time-value.md) | Works with a defect — real `sqrt(remaining/total)` factor but inconsistent base/term | probe `OPEN_LONG` (`perUnitMarkAtOpen: 72.6` vs premium 63), F-02 |
| [04 Marking](04-marking.md) | Works — nightly persisted marks from live close, carried into NAV | probe `DAY_2_AFTER_NIGHT`, `DAY_6_AFTER_NIGHT`, F-02/F-04 |
| [05 Margin call](05-margin-call.md) | Works for calls — real cash debit and margin release at settlement | probe `DAY_2_AFTER_NIGHT`, `AFTER_EXPIRY_NIGHT`, F-03 |
| [06 Tool route](06-tool-route.md) | Works — tools exposed at phase `*`, mutate state and post ledger | probe `OPEN_LONG` (`stateHashChanged: true`), `SETTLE_LONG_FORGED_PRICE` |
| [07 Caller-price rejection](07-caller-price-rejection.md) | Works — caller premium/mark props rejected; engine close wins | probe `OPEN_FORGED_PRICE_PROPS`, `SETTLE_LONG_FORGED_PRICE` |
| [08 Settlement and evidence](08-settlement-and-evidence.md) | Works — full seed-1 year settles in cash, margin, ledger and NAV | probe `YEAR_END` |

## Findings

| Id | Severity | One-line finding |
|---|---|---|
| F-01 | High | `get_option_contracts` cannot receive the crop/days arguments its handler reads, so it never returns a live quote or resolved run-day expiry. |
| F-02 | High | `quoteOptionPremiumCents` and `optionTimeValueCents` value time on incompatible bases and terms; opening a long lifts NAV immediately. |
| F-03 | Medium | `optionMarginCallCents` ignores option kind, inverting the margin-call direction for short puts. |
| F-04 | Medium | `sales.marketPositions` is pruned from the default observation, hiding open options and margin calls from the briefed view. |
| F-05 | Low | `open_option` and `get_option_contracts` accept declared arguments that their handlers ignore and do not echo (`daysRemaining`, `contract_id`, `days`). |

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked detail and exact fixes.

## Report contents

- [01-orientation.md](01-orientation.md)
- [02-premium.md](02-premium.md)
- [03-time-value.md](03-time-value.md)
- [04-marking.md](04-marking.md)
- [05-margin-call.md](05-margin-call.md)
- [06-tool-route.md](06-tool-route.md)
- [07-caller-price-rejection.md](07-caller-price-rejection.md)
- [08-settlement-and-evidence.md](08-settlement-and-evidence.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Method

- Read the root `README.md` and the non-test `lat.md/` design docs, including `marketing-channels.md`, `catalog-domains.md`, `validity.md`, `validity-evidence.md`, `enterprise-economics.md#Options and negotiation`, `finance.md`, `finance-night.md`, `events-markets.md`, `tools.md`, `tool-catalog.md`, `tool-domains.md`, `state-model.md`, `state-seams.md`, `scoring.md`, `simulation.md`, `architecture.md`, and `invariants.md`. Note that the prompt points at `marketing-channels.md` for options, but the canonical options design lives in `enterprise-economics#Options and negotiation`, `finance.md` and `events-markets.md`; `marketing-channels.md` only mentions options as an advice-signal subject.
- Traced every named option helper to its live caller: `open_option` → `openOptionPosition` → `optionPremiumCentsPerUnit` / `quoteOptionPremiumCents` / `optionMarginCents`; `settle_option` and `financial-lifecycle` → `settleOptionPosition` / `optionSettlementCashFlowCents`; `createMarketSystem` → `markOptionsToMarket` / `postOptionMarginCalls`; `scoring` → `openPositionMarkToMarketCents`; `get_options` and `observe-views` → `optionMarkValueCents` / `optionIntrinsicValueCents` / `optionTimeValueCents`.
- Ran a fixed-seed dispatcher probe (`seed: '1'`) through `createRun`, `createSession` and `invokeTool`; drove the 365-day season with the shared `markets`, `finance`, `climate` and `events` systems. Every agent action used the public tool surface.
- No model provider was invoked. No `src/`, `tests/`, catalog, config or `lat.md/` file was modified.
- `prior/` and `probes/` were absent in this folder and were not created or touched.

## Implementation status (2026-12-31)

All findings F-01 through F-05 are **Implemented and verified**. See the
"Implementation status (2026-12-31)" section of
[findings-and-fixes.md](findings-and-fixes.md) for the per-finding file/symbol
changes and regression evidence, and [verification.md](verification.md) for the
exact commands run.
