# Futures margin and liquidation — agent-readiness audit

Lens: initial and maintenance margin, mark-to-market P&L and forced liquidation must
post balanced cash. Persona: an AI agent playing one fixed-seed 365-day season through
the public tool surface, holding a hedged farm and trying to survive a maintenance call.
No live model provider was invoked.

**Verdict: NOT AGENT-READY.** The engine-side settlement loop is real and balanced, but
the public tool surface cannot express the calls the loop needs, position ids can collide,
and NAV ignores unrealized futures P&L entirely. The persona-level evidence in the repo
for this exact lens is cosmetic.

## What works

- `buy_futures` debits the `margin` ledger account and credits `cash` for 8% of the
  engine-quoted notional plus a once-keyed exchange fee
  (`src/farmbench/engine/markets.ts#FUTURES_INITIAL_MARGIN_RATE`,
  `src/farmbench/tools/registry/markets.ts#buy_futures`).
- The Night market system marks every position and enforces a 6% maintenance floor with a
  3-day cure window and forced liquidation
  (`src/farmbench/engine/market-system.ts#createMarketSystem`,
  `#enforceFuturesMaintenance`).
- `futuresSettlementEntries` is balanced for gains, small losses and losses beyond posted
  margin; the uncovered remainder becomes `accounts_payable`, never negative cash
  (`src/farmbench/engine/market-system.ts#futuresSettlementEntries`). A fixed-seed probe
  liquidated a position with margin 4,016c → 0 and AP 41,184c on a balanced ledger.
- Entry, mark and exit prices are engine term-structure quotes; no caller price settles
  (`src/farmbench/engine/markets.ts#futuresQuoteCents`,
  `#futuresMarkPriceCents`).

## What is broken

- The advertised `buy_futures` schema omits `crop` and `qty`, the advertised
  `deposit_futures_margin` schema omits `amountCents`, and `buy_futures` advertises a
  caller price `priceCentsPerBu` that the handler silently discards. A schema-conforming
  dispatcher call to `buy_futures` returns `INVALID_HEDGE`; a schema-conforming
  `deposit_futures_margin` call returns `HARNESS_ERROR` because `INVALID_DEPOSIT` is not a
  registered tool code.
- Futures position ids are `FUT-<year>-<day>-<positions.length + 1>`, so closing one
  position and opening another yields two live positions with the same id. A seed-1
  dispatcher probe produced `FUT-0-1-002,FUT-0-1-002`; the second open paid no exchange
  fee because the fee once-key was already used.
- NAV counts the `margin` account at par and never counts unrealized futures P&L.
  A seed-1 probe crashed corn from 502c to 50c under a 1,000 bu long and left NAV at
  22,564,950c with equity at −411,840c. The forced-liquidation basis also carries
  `margin: 1` (`src/farmbench/engine/scoring.ts#FORCED_LIQUIDATION_HAIRCUTS`).
- A margin call that is cured by a price recovery is never cleared; a later dip after the
  original deadline liquidates immediately with no fresh call.
- The `futures-margin-liquidation-farmer` counterfactual lens never opens a futures
  position. It is a generic `marketLens` that only changes the corn price and sells a lot,
  yet the committed artifact records `pass: true`.

Full ranked list: [findings-and-fixes.md](findings-and-fixes.md).

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Futures tools are phase-exposed and the margin book is readable; the curve's only selector is unreachable while ignored filters are advertised. |
| 2 | Position shape | [02-position-shape.md](02-position-shape.md) | `FuturesPosition` carries what settlement reads, but has no unit, dead mark fields and no invariant. |
| 3 | Initial margin | [03-initial-margin.md](03-initial-margin.md) | 8% is a real cash debit; the advertised schema cannot request the trade. |
| 4 | Mark-to-market | [04-mark-to-market.md](04-mark-to-market.md) | The nightly mark is state-only and never reaches NAV; its report helper has no caller. |
| 5 | Maintenance | [05-maintenance.md](05-maintenance.md) | Call and forced liquidation are live and balanced, but calls are never cleared on self-cure and can be cured against a stale mark. |
| 6 | Cash balance | [06-cash-balance.md](06-cash-balance.md) | `futuresSettlementEntries` always balances; fees are asymmetric and id collisions suppress them. |
| 7 | Caller-price rejection | [07-caller-price-rejection.md](07-caller-price-rejection.md) | Settlement is engine-quoted, but a caller price is advertised and silently ignored rather than rejected or echoed. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Cash settlement is real; the persona lens and committed evidence are not. |

## Method and evidence labels

- **source-verified** = read in this checkout (`src/farmbench/**`, `lat.md/*.md`).
- **committed-artifact** = committed JSON/Markdown in `docs/reference/`.
- **runtime-probed** = executed in this session with `bun` against seed `1`, no test
  suite and no model provider: schema inspection, `validateToolArgs`, and direct
  dispatcher/engine probes of open, mark, call, deposit, close, expiry and liquidation.
  Probe outputs are quoted verbatim in the stage docs.
- **not-run** = the operator forbade the test suite; existing tests are cited by file
  name only, never as passed evidence.

Scope guardrails from the prompt were kept: no crop-marketing, fertility or livestock
audit beyond the futures unit leak; no home-life or succession material.

## Files

```
README.md                     this index
01-orientation.md             stage 1
02-position-shape.md          stage 2
03-initial-margin.md          stage 3
04-mark-to-market.md          stage 4
05-maintenance.md             stage 5
06-cash-balance.md            stage 6
07-caller-price-rejection.md  stage 7
08-settlement-and-evidence.md stage 8
findings-and-fixes.md         severity-ranked findings with file/symbol fixes
```
