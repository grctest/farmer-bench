# Stage 4 — Variant pricing

Question: do `priceHtaContract` and `contractPricingType` drive locked, spot, spread and floor
outcomes at settlement?

## What the docs promise

`lat.md/events-markets.md` (`Contracts and futures`): `price_hta` locks a bounded, advice-weighted
HTA price one-shot; unpriced HTAs settle at the delivery-day reference. `lat.md/marketing-channels.md`
describes forward floors and basis spreads as clamped engine values.

## What the code does

`src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts` computes, per due contract
(lines 1136–1152):

```ts
effectiveType = contractPricingType(contract)
effectiveBasePrice =
  hta && !htaPriced   ? deliverySpot
  : basis             ? deliverySpot + (basisCentsPerUnit ?? 0)
  : min_price         ? Math.max(contract.priceCentsPerUnit, deliverySpot)
  : contract.priceCentsPerUnit
```

then multiplies by `getBuyerStanding(...).priceMultiplier`, applies
`qualityAdjustedPriceCents(price, lot.grade)`, and settles through `sellSpotLot` with
`priceIsStateDerived = true` (markets.ts lines 932–1138). `#priceHtaContract` (lines 726–829) is the
one-shot lock: it refuses a non-HTA, non-open or already-priced contract and writes
`priceCentsPerUnit = lockedPrice` plus `htaPriced: true`.

## Runtime probe (seed 1, engine-level, market moved 460 → 600 after signing)

| Variant | Signed price | Settled price | Cash posted | Invariant |
|---|---|---|---|---|
| `forward` | 481 | 481 (locked) | +48,100c | PASS |
| `hta` unpriced | 460 (unused) | 600 (delivery spot) | +60,000c | PASS |
| `hta` priced via `price_hta` | 460 locked | 460 | +46,000c | PASS |
| `basis` (+10) | 460 | 610 (600 + 10) | +61,000c | PASS |
| `min_price` (floor 500) | 500 | 600 (max(500, 600)) | +60,000c gross, +59,250c net of the 750c fee | PASS |

Play-CLI probe additionally showed `price_hta` on `FWD-0-1-0002` returns `htaPriced: true`, and a
second call returns `VALIDATION_ERROR` "HTA contract is already priced". So the four pricing
behaviours are real and distinct, and the one-shot lock holds.

## Gaps (source-verified)

1. **The unpriced HTA's stored price is misleading.** At signing `priceCentsPerUnit` is today's spot
   (460 on the probe) even though settlement ignores it while `htaPriced` is false.
   `get_contract_terms` spreads it without a "reference only" label, so an agent can believe it
   locked 460 when it will float.
2. **The formula is duplicated.** `priceHtaContract` locks `spot`/advice value; settlement
   re-implements the variant branch. They agree today for the plain HTA but are two authorities.
3. **HTA advice is unreachable from the provider schema** (`signalRef` absent on `price_hta`, stage
   2), even though `lat.md/events-markets.md` documents it.
4. **HTA lock fee not charged** (stage 3).
5. **`roll_forward_contract` re-prices the contract to spot** (`advanced-systems.ts` lines
   1478–1486, 1550–1555): it pays only the roll fee (lines 1502–1533), reports the price delta as
   `unrealizedSpreadCents`/`spreadSettled: false` (lines 1569–1580), yet persists the new price. The
   old-price buyback is never settled, so rolling when spot > locked price mints the spread at
   delivery. For min_price/basis/priced HTA the price is preserved; for forward, deferred pay and
   unpriced HTA it is replaced by spot.

## How to fix

- Rename/label the stored price for unpriced HTA (`referencePriceCentsPerUnit`, `locked: false`) and
  have `get_contract_terms` show the effective settlement basis per variant.
- Extract one `contractDeliveryPriceCents(contract, deliverySpot)` used by both
  `priceHtaContract` and settlement.
- Make a roll settle the old contract's spread (like `contractCancelOutcome`) instead of silently
  re-basing the price, or preserve the price for every variant.
- Advertise `signalRef` on `price_hta`.

## Evidence

- `runtime-probed`: engine probe `/tmp/opencode/probe-settlement.ts` (reproduced in stage 8),
  play probe `/tmp/opencode/probe-contracts.txt`.
- `source-verified`: marketing-contracts.ts, markets.ts, advanced-systems.ts as cited.
