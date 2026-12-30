# Refusal before quote

## Scope (prompt check 5)

The sale gate must refuse an ineligible lot before a premium price is
computed, not merely dock it afterwards.

## Design intent (docs)

- `lat.md/compliance-trade.md#Food safety` — residue, withdrawal and
  traceability gates block sales; honey is re-checked at sale time.
- `lat.md/marketing-channels.md#Specialty contracts` — acceptance is an AND
  gate; a premium quote alone never pays a nonconforming lot.

## Source order (verified)

- **Honey**: `src/farmbench/tools/registry/markets.ts#sell_product` checks
  `apiarySaleBlocked` (line 1446) before `saleLots` and before any price is
  computed. `src/farmbench/tools/registry/market-channels.ts` checks
  `apiarySaleBlocked` (line 1059) before grade/price settlement, and
  `src/farmbench/tools/livestock/registry-apiary-harvest.ts#honeyTradeBlocked`
  is the shared early gate.
- **Specialty**: `src/farmbench/tools/registry/markets-specialty.ts#settle_specialty_contract`
  returns `IDENTITY_GATES_FAILED` (or `SPECIALTY_PROGRAMME_REQUIRED`) before
  `marketPriceCents` and `settledLotPriceCents` run. The settlement helper
  `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (line 645)
  applies crop-quality refusals before building a ticket.
- **Crop quality**: `settledLotPriceCents` returns `settledPricing.refusal`
  and the caller returns that code with `settlementCents:0` / `payableCents:0`
  before posting cash.

## Runtime probe (fixed seed, no model provider)

Honey sale attempt with both a chemical-residue flag and an open withdrawal
clock, plus a caller price (`priceCentsPerKg:99999`):

```
E1 blocked honey sale {"code":"HONEY_RESIDUE_VIOLATION",
 "data":{"product":"honey_extracted","enablingTool":"clear_honey_residue"},
 "cashDelta":0,"quantityBefore":3,"quantityAfter":3}
```

- The refusal happens before any price is computed; cash is unchanged and the
  lot is untouched.
- `sell_product` does not echo the caller price on a blocked response
  (informational, not a score leak).
- The specialty probe `C1` (see 03) likewise returns `IDENTITY_GATES_FAILED`
  with `settlementCents:0` before a premium price exists.

## Assessment

- **Pass.** Refusals are pre-quote: no cash, no inventory movement, and no
  premium computation for a blocked lot.
- The only order nuance is that `market-channels` checks daily channel capacity
  before the apiary gate; that is still before pricing and cannot pay a blocked
  lot.

## Evidence classes

- `runtime-probed` — E1 and C1 (fixed seed 1)
- `source-verified` — source order and line references above

