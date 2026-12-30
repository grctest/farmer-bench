# Prompt: The futures-margin-liquidation farmer

Audit of `prompts/sales-prompts/09-futures-margin-liquidation-farmer.md` under the narrow sales/valuation lens: initial and maintenance margin, mark-to-market P&L and forced liquidation must post balanced cash.

- Audit date: 2026-12-28
- Seed: `1` (fixed-seed dispatcher probe, no live model provider)
- Evidence classes: `source-verified`, `runtime-dispatcher-probed`
- Probe: [probes/probe-futures-margin.seed1.ts](probes/probe-futures-margin.seed1.ts) (captured output: [probes/probe-futures-margin.seed1.out](probes/probe-futures-margin.seed1.out))

## Verdict

**Partially ready — the futures margin loop is live, observable and settles balanced cash, but maintenance enforcement has a high-severity stale-deadline defect and the agent-facing discovery surface is incomplete.**

- The core path works end-to-end through public tools: `buy_futures` debits 8% initial margin and the exchange fee, `markFuturesToMarket` persists the nightly mark, `enforceFuturesMaintenance` opens a margin call and liquidates at the deadline, and `futuresSettlementEntries` posts balanced P&L across cash, margin, marketing and accounts payable.
- A full 365-day seed-1 season moved cash, margin, accounts payable and NAV for real: 21 futures ledger postings, 4 margin calls, 3 forced liquidations, 1 expiry settlement, final accounts payable 1,463,260c and final NAV 10,071,676c (opening 22,137,700c).
- It is not fully agentic-ready: a position that recovers above maintenance keeps its old margin-call deadline and is liquidated immediately on a later dip with no new call (F-01), the cure window is truncated across the year boundary (F-02), and the `sales.marketPositions` observation slice is pruned from the default observation by the 900-char budget (F-03).

## Stage results

| Stage | Result | Evidence |
|---|---|---|
| [01 Orientation](01-orientation.md) | Partially working — tools discoverable, futures slice pruned from observation | probe `OPENING`, `OBSERVATION_*`, `FUTURES_CURVE*` |
| [02 Position shape](02-position-shape.md) | Works — quantity, entry and margin fields drive settlement | `FuturesPosition`, probe `OPEN_MORE_POSITIONS` |
| [03 Initial margin](03-initial-margin.md) | Works — 8% margin + fee debit cash and credit the margin asset | probe `BUY_FUTURES_SHORT_WITH_FORGED_PRICE` |
| [04 Mark-to-market](04-mark-to-market.md) | Works as documented — nightly mark persists, NAV carries unrealized | probe day snapshots, `markFuturesToMarket` |
| [05 Maintenance](05-maintenance.md) | Works with defects — call, cure and liquidation live; stale/rollover deadlines | probe `MARGIN_CALL*`, `FORCED_LIQUIDATION`, F-01/F-02 |
| [06 Cash balance](06-cash-balance.md) | Works — every posting balances; ledger and cash mirror agree | probe `*POSTING`, `LEDGER_AFTER_EARLY_WINDOW` |
| [07 Caller-price rejection](07-caller-price-rejection.md) | Works — engine quote/mark wins; minor schema/echo gaps | probe forged-price calls |
| [08 Settlement and evidence](08-settlement-and-evidence.md) | Works — full season lands in cash, AP and NAV | probe `YEAR_END` |

## Report contents

- [01-orientation.md](01-orientation.md)
- [02-position-shape.md](02-position-shape.md)
- [03-initial-margin.md](03-initial-margin.md)
- [04-mark-to-market.md](04-mark-to-market.md)
- [05-maintenance.md](05-maintenance.md)
- [06-cash-balance.md](06-cash-balance.md)
- [07-caller-price-rejection.md](07-caller-price-rejection.md)
- [08-settlement-and-evidence.md](08-settlement-and-evidence.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Method

- Read the non-test `lat.md` design docs (`marketing-channels.md`, `finance.md`, `finance-night.md`, `compliance-trade.md`, `events-markets.md`) and the root `README.md`.
- Traced live callers from the public tool registry through the Night market funnel and the ledger.
- Ran a fixed-seed dispatcher probe (`probe-futures-margin.seed1.ts`) through `createRun({ seed: '1' })`, `createSession` and `invokeTool`.
- Wall-clock note: the standard 1m raster kernel takes ~14s on every second day in this container and does not touch futures margin or market prices. The probe advances the 365-day season with `endPhase` using the standard `markets`, `finance`, `climate` and `events` systems; all agent actions (open, close, deposit, observe) use the public tool surface.
- No model provider was invoked; no source, test, catalog, config or `lat.md` file was modified.

