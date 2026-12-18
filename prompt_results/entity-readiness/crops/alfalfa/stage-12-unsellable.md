# Stage 12 — Unsellable and failed output

Verdict: **partially functional**. Evidence: source-verified.

## Gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | `sell_forage`, `sell_spot`, `manage_forage`, donation/feed/disposal paths, `get_inventory`. |
| Reachable | pass | refusal paths reachable from persisted grade/moisture/holds. |
| Executed | pass | `settledLotPriceCents` returns zero-price refusal + disposal; `sell_forage` returns payable 0. |
| Effective | partial | lower-grade sale and no-mint hold live; feed diversion exists for forage, but perennial stand failure/regrowth fallbacks are broken in default mode (AF-26-01). |
| Observable | pass | refusal codes, notices with enabling tools. |
| Settled/durable | pass | invariants prevent double sale / cash mint. |
| Repeatable | partial | replant works, regrowth does not (default). |

## Evidence matrix

| Claim | Source symbol / location | Class |
|---|---|---|
| Rain-downgraded lot sells lower grade | `alfalfaForageQuality` rainPenalty → grade → `settledLotPriceCents` (`GRADE_DISCOUNTS`) | source-verified |
| Wet-baled into combustion hazard → hard refusal | `forage.ts#baleForage` `WET_BALING_COMBUSTION_RISK`; `#forageLotSaleBlockReason`; `sell_forage` code path (788-795) | source-verified |
| Buyer refusal → zero payable + disposal | `market-sale-paths.ts#refusedSaleDisposal`, `#saleRefusalFor`, `#CROP_QUALITY_REFUSED_CODE`; `sell_forage` returns `payableCents: 0` | source-verified |
| `CONTRACT_FALLBACK_FACTOR = 0.8` unsold lot | `timing-curves.ts#CONTRACT_FALLBACK_FACTOR`, `#contractSettlementMode`; applied at harvest and quotes | source-verified |
| Diversion to feed | `forage.ts#FORAGE_EMERGENCY_FEED_LOT_PREFIX`, `forageBudgetClosure`; `sell_bulk_lot`, livestock feed paths | source-verified |
| Hard stop, no cash mint | `harvestToInventory` refuses cover/no-price crop; `assertBushelOnlyLot`, `lotConsumptionBlock`, `lienSaleGuard`, `assertStateInvariants` | source-verified |
| Graded lot not sold twice | `settle_elevator`/`sellSpotLot` inventory short on replay; `hasLedgerOnceKey` for charges; `assertStateInvariants` | source-verified |
| Stand establishment failure / aged floor | `alfalfaEstablishmentFactor`, `crop-kill-gates.ts#evaluateCropKillGates`, `alfalfaStandAgeFactor` floor 0.65 | source-verified |
| Perennial stand fallback in default mode | absent — zoned harvest sets fallow (AF-26-01) | source-verified |

## Complete trace

- **Exposed/schema**: sale and disposal tools in markets/forage domains; caller
  grade/price arguments echoed as ignored.
- **Reachable/executed**: a refused sale returns zero payable with a disposal
  descriptor; a wet bale is refused at bale time and again at sale.
- **Effective**: no caller label clears `refusalReason`, `donRiskPct`,
  `effectiveGradeForLot` or the combustion hold; contract fallback avoids
  minting the full price without a buyer.
- **Observable/recoverable**: `WET_BALING_COMBUSTION_RISK`,
  `CROP_QUALITY_REFUSED`, enabling tools `manage_forage`/`sell_forage`.
- **Settlement/NAV**: refused sale posts no cash; disposal may post a cost;
  graded lot value survives in inventory NAV until sold or spoiled.
- **Repeatability**: replay refused by inventory/once keys.
- **Findings**: AF-26-01 (Critical, shared). Commercial fallback for an
  unsellable hay lot is otherwise complete.
