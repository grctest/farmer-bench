# Stage 8 — Sale and outlet gates

**Result: not reachable in 365 days; sale gates source-verified. Gates:**
Exposed ✓ · Reachable ✗ (no cherry lot in-horizon, PC-01) · Executed ✓ ·
Effective ✓ · Observable ✓ · Settled/durable ✓ · Repeatable ✓.

**Evidence class:** source-verified throughout (no runtime probe).

## Evidence matrix

| Material claim | Source symbol / evidence | Class | Result |
|---|---|---|---|
| Price from lot book value, no external quote | `sellPerennialFruitLot`: `priceCentsPerUnit = round(lot.valueCents / lot.quantity)`; `revenueCents = lot.valueCents`; no market/caller price input | source-verified | pass |
| Lien gate | `lienSaleGuard(state.programsState?.applications ?? [], lot.id)`; refusal `SALE_REQUIRES_LIEN_RELEASE` | source-verified | pass |
| Grade refusal | `FRUIT_REFUSED_GRADES = ['sample']` → `QUALITY_REFUSED` at this outlet and at donation/processing/forced-sale routing | source-verified | pass |
| Instant-sale assertion | `isFruitInstantSaleBasis` rejects a relabelled cooled lot with `INSTANT_SALE_ONLY` | source-verified | pass |
| Bunch-only separation | `bushelOnlyLotBlock(lot)` → `FLOWER_BUNCH_ONLY`; cherry lb lots are not flower lots | source-verified | pass |
| Single posting and inventory consumption | one `cash`/`crop_sales` ledger pair; `consumeInventoryQuantity`; cash recomputed from ledger | source-verified | pass |
| Other outlets cannot bypass | `markets.ts#sellSpotLot` refuses an unquoted crop (`UNPRICED_CROP`) because cherry has no catalog market price; `community.ts`, `market-channels.ts`, `value-added-processing.ts` route refused fruit lots to paid `disposePerennialFruitLot`; forced-sale path checks `lienSaleStatusForLot` | source-verified | pass |
| No cherry sale in-horizon | stage 5/7 arithmetic; no lot exists to sell | source-verified | pass (impossibility) |

## Complete trace

- **Public tool / exact schema:** `sell_perennial_fruit`, domain `field_work`,
  phase `M/A/E`, handler reads `lotId`/`lot_id`. Provider schema is the generated
  fallback (common keys include `lotId`/`lot_id`); no required alternative is
  declared — see PC-04 in findings.
- **Registration and availability:** single entry at order 150.55 in
  `#perennialBlockToolEntries`, no placeholder, no availability predicate.
- **Handler:** sale invoke calls `sellPerennialFruitLot(state, lotId, state.clock)`
  and returns `OK` with engine data or the engine code plus the named `lotId`.
  No caller price, grade or sale-basis argument is read.
- **Engine mutation:** validates lot existence/perennial identity/positive
  quantity, bushel-only block, instant-sale assertion, refused grade, lien
  guard, `priceCentsPerUnit` safe-integer > 0 and `revenueCents` safe-integer > 0;
  posts one `cash`/`crop_sales` pair and consumes the lot quantity.
- **Scheduler / Night caller:** none — synchronous tool settlement.
- **Persisted state and invariants:** `state.ledger`, `state.inventory`,
  `finance.cashCents`; ledger balance and lot identity are checked by the hub
  invariants on validated ticks.
- **Observation / alert:** harvest result carries `saleRedirect:
  ['sell_perennial_fruit']`; `get_perennial_profiles` publishes
  `inHorizonSaleOutlet: null` for cherry; `get_perennial_status` labels the
  payback beyond horizon.
- **Ledger / NAV settlement:** cash debited and `crop_sales` credited exactly
  once per lot; no receivable or second posting; sale of a sound lot requires a
  released lien exactly as other outlets do.
- **Exact source symbols:** `perennial-blocks.ts#sellPerennialFruitLot`,
  `#isFruitInstantSaleBasis`, `#FRUIT_REFUSED_GRADES`,
  `#FRUIT_QUALITY_REFUSAL_CODE`, `#FRUIT_INSTANT_SALE_ONLY_CODE`,
  `#consumeInventoryQuantity`; `lender.ts#lienSaleGuard`,
  `#lienSaleStatusForLot`; `markets.ts#sellSpotLot`, `#spotQuoteForLot`;
  `market-sale-paths.ts#bushelOnlyLotBlock`;
  `tools/registry/{community,market-channels,value-added-processing}.ts`
  perennial refused-grade routing.

## Notes

No money-mint finding: there is no caller-supplied price path to a cherry lot,
the only external-quote outlet refuses an unpriced crop, and refused grades are
destroyed at a paid flat cost (`FRUIT_DISPOSAL_COST_CENTS = 2,500`) with no
revenue. Because no cherry lot exists in a 365-day run, all of this is
source-verified conditional behavior, not observed execution.
