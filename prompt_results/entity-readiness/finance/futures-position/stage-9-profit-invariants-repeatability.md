# Stage 9 — Profit, invariants and repeatability

**Stage verdict: Not verifiable for economics; source-verified for invariants
and persistence.**
**Evidence class: `source-verified` for structure; no `runtime-probed` result;
`committed-artifact` only as dated historical context.**

## Fixed-seed reconciliation (source-derived)

Run identity chosen for this audit: seed `3`, ruleset `standard`, canonical
`standard` opening (`day 1 / year 0 / morning`, cash 10,000,000¢), horizon 365
days / 1,460 ticks. No fixed-seed dispatcher run was executed, so the following
is an arithmetic identity, not a claim of runtime success.

### Cash-flow identity for one futures position

Let `M` = initial margin, `F` = exchange fee (1 bp of notional, min 1¢),
`E` = entry price, `X` = exit/expiry mark, `Q` = quantity, `d = +1` long
(`−1` short).

1. Open: `cash −= M + F`; `margin asset += M`; `marketing expense += F`.
2. Every Night: mark `X_t = futuresMarkPriceCents(...)`; store
   `unrealized = round((X_t − E) × Q × d)`; no cash movement.
3. Close (manual): `pnl = round((X − E) × Q × d)`;
   `cash += max(0, M + pnl) − F`; `margin −= M`; loss → `marketing`,
   gain → `other_income`; uncovered loss → `accounts_payable`.
4. Expiry / forced liquidation: same settlement without the close-side fee
   currently (FUT-11).
5. NAV before settlement: `cash + margin + unrealized` (the `margin` bucket in
   `computeNav` is the ledger margin balance plus the live mark).
   NAV after settlement: the same total moves into cash; an uncovered loss
   becomes an obligation (`accounts_payable`), so NAV cannot be inflated.

Net over the position life: `pnl − F_open (− F_close if manual)`; carry is
already embedded in `E` (0.6 bp per day to expiry) and converges to spot at
expiry. The instrument is a zero-sum price hedge plus fees/carry; no production
is created.

### Why 365 days are structurally reachable

- Opening is available every morning/afternoon/evening with only cash as a gate.
- Expiry is auto-settled on the stored `expiryDay` inside the Night block, so
  an opened contract always terminates within the horizon even with no agent
  action; `nextFuturesPositionId` is monotonic and never recycles ids.
- Margin calls are evaluated every Night and force liquidation after three
  nights if uncured.
- Positions opened with a delivery day before `today` get
  `expiryYearIndex = yearIndex + 1`, so a December hedge persists into the next
  year and is still visible via `get_futures_positions` and `namedDeadlines`.
- Seed `3` does not change the futures mechanics: all prices come from the
  market state stepped by seed and day, and the constants/quote/floor logic do
  not read the seed directly.

### Second-year repeatability (source)

`state.market.positions` lives in `FarmState` and is not reset at the year
boundary (`advancePhase` only rolls the clock). A position opened in year 0
with `expiryYearIndex 1` remains valid across the boundary; a new year-1 hedge
gets a fresh monotonic id; fees, margin and ledger postings continue in the
same journal. The counter-party reputation (`state.reputation`) is likewise
persisted, so the floor factor changes across years based on accumulated
standing (though futures does not write it — FUT-09).

## Invariants and durability evidence

| Check | Exact source | What it guarantees | Evidence |
|---|---|---|---|
| Position shape/bounds | `src/farmbench/engine/state/invariants.ts#assertFuturesPositions` | Unique non-empty id, crop, valid expiry day/year, positive finite quantity and entry price, non-negative margin, finite mark, valid side, bounded call fields | source-verified |
| Ledger balance | `src/farmbench/engine/ledger.ts#assertLedgerBalanced` (invoked by `assertStateInvariants`) | Every futures posting balances; cash mirror equals ledger | source-verified |
| Cash mirror | `state.finance.cashCents = accountBalanceCents(ledger, 'cash')` in all futures mutations | No cash/ledger drift | source-verified |
| Margin mirror | `futuresMarginAssetCents(state)` reads the ledger; `computeNav` adds it | Open margin cannot be double-counted or lost | source-verified |
| NAV marks | `scoring.ts#computeNav` → `openPositionMarkToMarketCents` | Live unrealized P&L is in NAV; forced haircut for `margin` is 1 | source-verified |
| Idempotency | onceKeys `FUTURES-EXPIRY:<id>`, `FUTURES-LIQUIDATION:<id>`, `futures-exchange-fee:<id>:...` | Replayed Night cannot double-post | source-verified |
| Snapshot durability | `assertStateInvariants` also runs on persisted reads (`lat.md/simulation.md#Farm state and invariants`) | A corrupt futures position fails at the boundary | source-verified |
| Terminal settlement | `scoring.ts#forcedLiquidationBreakdown` includes `margin` at par; `terminalSettlementPayout` preserves total | An open position is not valued above its mark in forced liquidation | source-verified |

## Technical support vs economic result

- **Technical support (source):** the loop exists end to end — open, nightly
  mark, call, cure, roll, close, expiry, forced liquidation, ledger, NAV,
  observation, invariants. Defects in stage 4/7/8 prevent calling it fully
  functional: the cure rejection code, stale call deadlines, and pruned
  observation slice.
- **Economic result:** not established. No fixed-seed 365-day run was executed.
  A single seed or a generic reference profit cannot establish entity
  profitability, and the instrument is by construction a hedge with fees
  (1 bp/side), carry (0.6 bp/day) and margin opportunity cost rather than a
  production source.

## Historical committed probe (not current proof)

`prompt_results/agent-sales-readiness-v2/futures-curve-farmer/probes/probe-futures-curve.seed1.out`
and `.../futures-margin-liquidation-farmer/probes/probe-futures-margin.seed1.out`
record a seed-1 dispatcher year in which open positions settle, margin is
released, cash and ledger agree, and an uncovered loss books to
`accounts_payable`. Those artifacts are dated (2026-12) and were produced from
an earlier revision; they are cited only as historical context, not as evidence
that today's source behaves identically. Their probe also recorded a stale
margin-call deadline after recovery, which matches the current source defect
(FUT-06).

## Findings

- **FUT-11 (Low)** expiry/liquidation fee omission changes the per-year fee
  arithmetic by one side per auto-settled position.
- **FUT-16 (Low)** an uncovered loss is a persistent liability with no
  repayment path or payable-wall row.
- **FUT-10 (Medium)** open margin is absent from the covenant current-assets
  test.
