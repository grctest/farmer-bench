# 03 — Position fields

**Question:** does `FuturesPosition` store `expiryDay`/`expiryYearIndex`, and does
settlement read them?

**Verdict:** **Working.** Both fields are persisted on `FuturesPosition`, validated
by state invariants, re-read by the nightly mark and expiry settlement, and
surfaced by `get_futures_positions` / the observation slice.

## Design intent

`lat.md/events-markets.md#Contracts and futures` says futures are cash-settled at
the stored expiry: `settleExpiredFutures` releases margin, books P&L through
`futuresSettlementEntries`, removes the position and moves no bushels. `lat.md/
state-model` invariants are enforced in `src/farmbench/engine/state/invariants.ts`.

## Source trace

- `src/farmbench/engine/markets.ts#FuturesPosition` declares
  `expiryDay: number` and `expiryYearIndex: number` as required fields alongside
  `crop`, `quantityBu`, `side`, `entryPriceCents`, `marginCents`.
- `buy_futures` writes both fields from the same `deliveryDay` and the
  year-boundary rule (`deliveryDay < clock.day ? yearIndex + 1 : yearIndex`).
- `roll_futures` strips old mark/margin-call fields and writes the new
  `expiryDay`/`expiryYearIndex` on the rolled position.
- `src/farmbench/engine/market-system.ts#settleExpiredFutures` filters positions
  with
  `expiryYearIndex < clock.yearIndex || (expiryYearIndex === clock.yearIndex && clock.day >= expiryDay)`
  and marks each through `futuresMarkPriceCents` (which takes
  `expiryDay`/`expiryYearIndex` from the position) before posting
  `FUTURES-EXPIRY:<id>`.
- `src/farmbench/engine/state/invariants.ts` requires `expiryYearIndex` to be a
  non-negative safe integer and `expiryDay` an integer 1..365.
- `get_futures_positions` (`src/farmbench/tools/registry/quotes.ts`) returns both
  fields for each position, and the observation slice computes `daysToExpiry`
  from them.

## Runtime evidence (seed 1)

From `probes/probe-futures-curve.seed1.ts`:

- `POSITION_FIELDS_READBACK` — open positions report
  `expiryDay: 90, expiryYearIndex: 0` and `expiryDay: 180, expiryYearIndex: 0`.
- `ONE_DAY_CONTRACT_BEFORE_EXPIRY` — a short opened on day 181 with
  `deliveryDay: 182` reports `expiryDay: 182, expiryYearIndex: 0`,
  `entryPriceCents: 450`, `markCents: 458`.
- `ONE_DAY_CONTRACT_SETTLED` — at day 183 morning the position is gone and the
  expiry posting is
  `cash debit 33,000 / margin credit 36,000 / marketing debit 3,000`
  with notice `FUTURES_EXPIRY_SETTLED` ("settled at expiry 182 with P&L -3000c").
  The P&L equals `(451 - 450) * 1000 * -1`: the expiry mark is the engine spot,
  as documented.
- `probes/probe-futures-curve-yearwrap.seed1.ts` — buying `deliveryDay: 30` on day
  300 stores `expiryYearIndex: 1` at the same quote the curve showed (468c).

## What works

- Expiry fields are stored, validated, read by the mark and the expiry filter,
  and returned to the agent.
- `futuresSettlementEntries(marginCents, pnlCents)` itself is deliberately
  expiry-agnostic — it is a balanced ledger posting helper. Expiry
  differentiation happens upstream in `settleExpiredFutures` and
  `futuresMarkPriceCents`. This is correct: settlement does differentiate by
  expiry, just not inside that helper.

## What is broken or missing

- Nothing blocking. The doubled `expiryYearIndex` calculation in `buy_futures`
  (`quoteExpiryYearIndex` and the inline field) is duplicate logic that could
  diverge; recommend computing once.
- `get_futures_curve` rows omit `expiryYearIndex` / `deliveryYearIndex` (see
  F-06), so the curve read does not show the year that the position later stores.

## Fixes

- Derive `deliveryYearIndex` once in `buy_futures` and reuse it for the quote and
  the position field.
- Return `deliveryYearIndex` on each `get_futures_curve` row so the curve and
  `get_futures_positions` agree visibly.
- Regression test: a one-day contract must settle with `FUTURES_EXPIRY_SETTLED`
  and a balanced ledger (already covered by
  `tests/unit/engine/p0-markets-core-integrity.test.ts` and the probe above).

