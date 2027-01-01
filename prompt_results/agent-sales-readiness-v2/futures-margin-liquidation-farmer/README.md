# Prompt: The futures-margin-liquidation farmer

Audit of `prompts/sales-prompts/09-futures-margin-liquidation-farmer.md` under the narrow sales/valuation lens: initial and maintenance margin, mark-to-market P&L and forced liquidation must post balanced cash.

- Audit date: 2026-12-28
- Seed: `1` (fixed-seed dispatcher probe, no live model provider)
- Evidence classes: `source-verified`, `runtime-dispatcher-probed`
- Probe: [probes/probe-futures-margin.seed1.ts](probes/probe-futures-margin.seed1.ts) (captured output: [probes/probe-futures-margin.seed1.out](probes/probe-futures-margin.seed1.out))

## Verdict (2026-12-31, post-implementation)

**Ready — every finding in this report is implemented and verified; the futures margin loop is live, observable, enforces maintenance correctly and settles balanced cash.**

- F-01 stale margin-call deadlines are now cleared on recovery; a later dip starts a fresh call.
- F-02 cure windows use absolute day ordinals and survive the crop-year boundary.
- F-03 `sales.marketPositions` is in the sales-slice floor under the 12k budget; the observation exposes the futures book.
- F-04 `get_futures_curve` accepts `crop`/`cropId`/`crop_id`, `deliveryDays` and the legacy `days` alias.
- F-05 forced liquidation and expiry now charge the published close-side exchange fee with stable once keys.
- F-06 caller price aliases are echoed in `ignoredArgs`; the engine quote remains the only settlement authority.
- F-07 `get_futures_positions` returns `buy_futures` on an empty book and `deposit_futures_margin` under a call.
- F-08 `nightlyPositionMarks` is consumed by the live `get_futures_positions` path.
- F-09 `buy_futures` defaults to a contract 90 days ahead instead of expiring the same Night.
- F-10 accounts payable is on the payables/obligations wall with `pay_accounts_payable` to settle it from cash.
- F-11 the `FuturesPosition` docstring now matches the published 6% maintenance rate.

Evidence: [probes/probe-futures-margin.impl.seed1.ts](probes/probe-futures-margin.impl.seed1.ts) / [probes/probe-futures-margin.impl.seed1.out](probes/probe-futures-margin.impl.seed1.out) and `tests/unit/engine/sales-readiness-futures-margin.test.ts`. See [findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-31) for the full status table and [verification.md](verification.md#implementation-verification-2026-12-31) for the commands run and their results.

## Audit verdict (2026-12-28, superseded by the implementation above)

**Partially ready — the futures margin loop is live, observable and settles balanced cash, but maintenance enforcement has a high-severity stale-deadline defect and the agent-facing discovery surface is incomplete.**

- The core path works end-to-end through public tools: `buy_futures` debits 8% initial margin and the exchange fee, `markFuturesToMarket` persists the nightly mark, `enforceFuturesMaintenance` opens a margin call and liquidates at the deadline, and `futuresSettlementEntries` posts balanced P&L across cash, margin, marketing and accounts payable.
- A full 365-day seed-1 season moved cash, margin, accounts payable and NAV for real: 21 futures ledger postings, 4 margin calls, 3 forced liquidations, 1 expiry settlement, final accounts payable 1,463,260c and final NAV 10,071,676c (opening 22,137,700c).
- It is not fully agentic-ready: a position that recovers above maintenance keeps its old margin-call deadline and is liquidated immediately on a later dip with no new call (F-01), the cure window is truncated across the year boundary (F-02), and the `sales.marketPositions` observation slice is pruned from the default observation by the 900-char budget (F-03).

## Stage results

| Stage | Result | Evidence |
|---|---|---|
| [01 Orientation](01-orientation.md) | Works — tools discoverable, futures slice survives the observation budget (F-03, F-04, F-07) | probe `OPENING`, `OBSERVATION_MARKET_POSITIONS`, `FUTURES_CURVE*` |
| [02 Position shape](02-position-shape.md) | Works — quantity, entry and margin fields drive settlement | `FuturesPosition`, probe `OPEN_MORE_POSITIONS` |
| [03 Initial margin](03-initial-margin.md) | Works — 8% margin + fee debit cash and credit the margin asset | probe `BUY_FUTURES_SHORT_WITH_FORGED_PRICE` |
| [04 Mark-to-market](04-mark-to-market.md) | Works as documented — nightly mark persists, NAV carries unrealized | probe day snapshots, `markFuturesToMarket` |
| [05 Maintenance](05-maintenance.md) | Works — call, cure, recovery and liquidation live; year-boundary cure fixed (F-01, F-02, F-05) | probe `STALE_DEADLINE_AFTER_RECOVERY`, `YEAR_BOUNDARY_AND_FEE` |
| [06 Cash balance](06-cash-balance.md) | Works — every posting balances; ledger and cash mirror agree; accounts payable can be settled (F-10) | probe `*POSTING`, `ACCOUNTS_PAYABLE_SETTLEMENT` |
| [07 Caller-price rejection](07-caller-price-rejection.md) | Works — engine quote/mark wins; caller price aliases echoed (F-06) | probe forged-price calls |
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

