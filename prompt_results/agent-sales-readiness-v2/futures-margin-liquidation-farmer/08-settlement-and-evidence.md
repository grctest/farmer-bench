# Stage 8 — Settlement and evidence

Does a fixed-seed 365-day year show margin, P&L and liquidation landing in cash,
receivables, NAV or buyer standing, or is the book cosmetic?

## What the docs promise

`lat.md/validity-evidence.md` (Counterfactual lens harness): the 120 published lenses each
have a paired fixed-seed counterfactual in the reference artifact, and a lens whose
settlement seam is advisory-only is "represented by the nearest priced proxy, named in
its `seam` field, rather than by a private scoring rule". `lat.md/finance.md`: NAV is a
projection of posted entries. `lat.md/scoring.md`: scores carry both holding and forced
liquidation bases.

## Evidence inventory (what actually exists)

| Evidence | File/symbol | Covers margin call/liquidation? |
|---|---|---|
| Unit test "mark-to-market plus forced liquidation leaves cash and margin balanced" | `tests/unit/engine/enh-futures-settlement-integrity.test.ts` | Yes, at engine level (not run here) |
| Scripted sales scenario `futures_options_settlement` | `src/farmbench/runner/scripted.ts` lines 744–780; committed in `docs/reference/scripted-year-baseline.json` lines 95–124 | No: buy → close → open option → settle option, same day |
| Committed reference scenario band | `scripted-year-baseline.json` lines 351–355: `basis: provisional-interim`, NAV ratio band 0.5–3 | Very loose |
| Persona lens `futures-margin-liquidation-farmer` | `src/farmbench/runner/lifecycle-drivers-environmental.ts` lines 1168–1174; result at `scripted-year-baseline.json` lines 980–987 | **No** |

### The persona lens is cosmetic

The lens is declared as

```ts
marketLens('futures-margin-liquidation-farmer', 'market.corn price', 550, 300,
           ['margin-held', 'liquidated'])
```

`marketLens` (`lifecycle-drivers-environmental.ts`, lines 718–744) stocks one corn lot,
sets the corn price to 550c (careful) or 300c (control), and runs `SALE_STEPS`
(`sell_spot` after two `end_phase` calls, lines 218–230). It never calls `buy_futures`,
never posts margin, never marks a position, never breaches maintenance and never
liquidates. The two arms differ only in the corn sale price, and the committed artifact
records `pass: true` with a 14,949c cash delta on seed 3. The lens is not flagged
`proxy: true` even though it prices a different mechanic than its name claims. Its
neighbour `futures-curve-farmer` is the same shape.

### What the dispatcher/engine probes in this audit established

- Open: real `margin` debit + `cash` credit + once-keyed fee (seed 1).
- Mark: state-only; NAV unchanged under a −452,000c unrealized move.
- Call: issued after a crash, deadline day + 3, notice names
  `deposit_futures_margin`.
- Liquidation: balanced posting, margin released, AP for the uncovered loss, position
  removed.
- Deposit: can clear a call against a stale mark (live equity still below floor).
- Expiry: margin returned with no exchange fee.
- Ids: two live positions with the same id after a close + open.

No 365-day futures run was executed. The only committed long-horizon evidence for this
persona is the cosmetic lens above, and the only committed end-to-end futures evidence is
a same-day open/close in the scripted scenario.

## Verdict

The **cash book is real**: margin debits, fee postings, margin releases and uncovered
losses all land in the ledger and in `finance.cashCents`, and liquidation is balanced.
The **mark-to-market book is cosmetic with respect to NAV**: unrealized P&L is persisted
but never priced into either NAV basis, so a 365-day run can end with a deeply
underwater futures position and an unchanged score. The **persona evidence is
cosmetic**: the lens named after this mechanic exercises none of it.

## Fix

- Replace the `marketLens` with a real futures lens: open a position through
  `buy_futures`, set the mark below maintenance in one arm and above in the other,
  deposit or let it liquidate, and assert a NAV/cash delta. If that is too heavy for the
  lens harness, mark the lane `proxy: true` and rename it to what it prices.
- Add a scripted sales scenario `futures_margin_liquidation` (open → crash → call →
  cure/fail → liquidate) and a 365-day seed-1 attempt that ends with an open position, so
  the NAV treatment of unrealized P&L is pinned.
- Tighten the reference band for `futures_options_settlement` from
  `provisional-interim` 0.5–3 once the scenario actually exercises settlement.
