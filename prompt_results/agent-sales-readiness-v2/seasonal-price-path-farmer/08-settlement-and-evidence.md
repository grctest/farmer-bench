# 08 · Settlement and evidence — does value land in cash / receivables / NAV / standing?

**Verdict: PASS for landing; pulse premium truncated at spot (F-01)** `[source-verified]` + `[committed-artifact]`

## Settlement mechanics

`sellSpotLot` (`engine/markets.ts:802-978`) in one atomic state transition:

- consumes inventory (`consumeInventoryQuantity`, reserved-quantity guards for
  crop-share/haul at :847-860),
- posts a balanced ledger entry: debit `cash` (or `receivables` for deferred
  settlement accounts) for net revenue, debit `storage` for drying fees, credit
  `crop_sales` for gross (`markets.ts:895-933` via `postLedgerEntry`),
- writes `finance.cashCents` from the settlement (`:888-892,936-940`),
- updates linked forage lots (`:943-968`).

Deferred-pay forwards book receivables at delivery and collect at Night/evening
sweeps with buyer-default haircuts (`engine/marketing-contracts.ts:789-861,970`).
Futures settlement posts margin + P&L balanced entries, losses beyond margin to
`accounts_payable` (`engine/market-system.ts:1052-1094`).

## Downstream effects

- **Cash/ledger:** `accountBalanceCents(ledger,'cash')` is the cash reader at
  every outlet; the ledger is the audit trail (memo per sale, e.g.
  `Spot sale: ${crop}`, advice suffix when a signal applied).
- **NAV:** sale proceeds enter the single NAV fold as cash (and receivables at
  carrying value) once inventory leaves (`engine/scoring.ts:767` fold;
  `lat.md/marketing-channels.md:5-9` settlement constraints). Inventory remaining
  is carried at lot book value — so an unsold lot does **not** mark up with the
  seasonal close in NAV either; the pulse is invisible in NAV until sold, and at
  spot sale it is capped by the same book value (F-01).
- **Buyer standing:** tools call `recordBuyerSale(state, buyer, revenue)`
  (`engine/buyer-standing.ts:158-164`) after settlement — standing then feeds
  future `priceMultiplier` (`:130-132`) and blacklist gates (`:148-155`).
  Night limit fills also record (`market-system.ts:1660`).
- **Invariants:** `assertMarket` (positive whole-cent prices, valid profiles,
  unique contract ids) runs in the state-invariant hub
  (`engine/state/invariants.ts:1579-1619`); ledger balance is enforced by
  `postLedgerEntry` construction.

## Committed evidence (not re-probed)

`pulse_grain_sale` seed 1 (core mechanic scenario): `sell_spot` OK,
`targetValueFlowCents: 46000`, profit +8148c, `ledgerBalanced: true`
(`docs/reference/scripted-year-baseline.json:49-74`) `[committed-artifact]`.
The full-year scripted driver is unprofitable on seeds 1–3 (README:3) — that is
whole-farm economics, out of this lens; it does not contradict the sale chain.

## Cosmetic? No.

Cash, receivables, inventory, standing and NAV all move through the same
`sellSpotLot` choke point. The defect is *price level* (F-01/F-02), not absence
of settlement.
