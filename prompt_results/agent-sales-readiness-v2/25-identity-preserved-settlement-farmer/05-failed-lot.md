# Stage 5 — Failed lot

Question: check `FAILED_LOT_DISCOUNT_CENTS_PER_BU`; does a failed gate actually discount or reject
the lot?

## What works

- **source-verified** A failed gate on a gated settlement returns `IDENTITY_GATES_FAILED` with
  `settlementCents: 0`, `failed: specialtyIdentityFailures(gates)`, `enablingTool: 'sample_lot'` and
  unchanged state (`markets-specialty.ts:1163-1231`). No cash, no inventory consumption.
- **source-verified** `FAILED_LOT_DISCOUNT_CENTS_PER_BU` is 40 (`specialty-contracts.ts:328`) and
  `failedLotPriceCents` subtracts it from the commodity price, floored at 0
  (`specialty-contracts.ts:331-345`).
- **source-verified** The discount is applied on exactly one public path: canola specialty oil
  diverted to `feed` (`markets-specialty.ts:1167-1216`), which pays
  `round(quantity * failedLotPriceCents(commodityPrice))` and records `identityFailures` in the
  result. That is a real discounted cash settlement, not a notice.
- **source-verified** `contaminationDowngrade` appends `_downgraded` to a caller-contaminated grade
  (`specialty-contracts.ts:219`), and the downgraded label prices through the default 5% grade
  discount rather than the conforming grade's rate (documented in `lat.md/marketing-channels.md:19`).

## What is missing for an agent

- **source-verified** There is no general failed-lot discount outlet: other programmes simply
  refuse. An agent holding a failed lot must dispose of it elsewhere (spot/elevator), where the
  `_downgraded` label and the ordinary grade ladder apply. The rejection payload names
  `sample_lot` as the enabling tool, but re-sampling cannot change gate outcomes that derive from
  persisted field/seed/refuge state.

Fix: surface the ordinary-outlet redirect (lot id, expected unit, `sell_spot`) in the
`IDENTITY_GATES_FAILED` payload so the agent knows where the discounted lot can actually go.
