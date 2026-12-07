# Stage 10 - Sale economics by quality grade (sunflower)

**Stage question:** Does a 25c/lb spot settle as pounds x cents from persisted truth at every outlet, with no caller price, grade/moisture/identity gates enforced, and a specialty oil premium only after its oil/identity thresholds?

**Evidence base:** source-only (no runtime probe).

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass (`sell_spot`, `sell_product` redirect, `sell_specialty`, channel tools) | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass (grade haircut, docks, standing, IP premium) | source-verified |
| Observable & recoverable | Pass (refusal reasons and disposal) | source-verified |
| Settled & durable | Pass (post once through the ledger) | source-verified |
| Repeatable & economical | N/A (economics of the year in stage 13) | source-only |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| Spot reference 25c/lb | `src/farmbench/catalog/data/crops/sunflower.json:64-68` | source-verified | present |
| `settledLotPriceCents` single authority | `src/farmbench/engine/market-sale-paths.ts:474` | source-verified | live |
| Caller price ignored | `src/farmbench/engine/market-sale-paths.ts:474-720`; callers pass state truth | source-verified | present |
| `buildSettlementTicket` | `src/farmbench/engine/elevator.ts:916` | source-verified | live |
| `sell_spot` converts the bushel quote to the pound lot | `src/farmbench/tools/registry/markets-tool-sell-spot.ts:445-464`, settlement `:607` | source-verified | correct unit |
| Severe-moisture gate at the sunflower profile | `markets-tool-sell-spot.ts:460-499` (15%) | source-verified | live |
| Drying fee and shrink on the oilseed lb->bu basis | `markets-tool-sell-spot.ts:470-530`; `src/farmbench/engine/elevator.ts:209` | source-verified | live |
| Specialty outlet uses persisted gates | `src/farmbench/tools/registry/markets-specialty.ts:1230-1380` | source-verified | live |
| IP premium converted per pound-equivalent | `markets-specialty.ts:1346-1362` | source-verified | correct |
| `sunflower_oil` programme premium 120c/bu, oil >=40% / FFA <=2% | `src/farmbench/engine/specialty-contracts.ts:857-880` | source-verified | present |
| Unsigned oil programme falls back to 0.8x spot | `src/farmbench/engine/timing-curves.ts:1056-1058`, `:1110-1130` (`CONTRACT_FALLBACK_FACTOR`) | source-verified | live |
| `oil_crush` channel limited to sunflower in pounds | `src/farmbench/catalog/data/markets/markets.json:134`; `lat.md/flowers.md:53-57` | source-verified | present |
| `specialtyCropEconomicsBand` per crop | `src/farmbench/engine/crop-quality.ts:1798` | source-verified | present |

## End-to-end trace

`sell_spot` / `sell_product` / `sell_specialty` -> lot lookup -> handling profile -> severe gate (reject to `manage_storage`) -> drying fee/shrink on lb->bu -> `settledLotPriceCents` (grade, mycotoxin, refusal, standing) -> `buildSettlementTicket` -> `postLedgerEntry` -> cash.

## Source-verified specifics

- The lot unit is pounds and the catalog price unit is pounds, so `quantity x priceCentsPerUnit` is pound-cents; `harvestToInventory` stores `valueCents` on that basis (`harvest.ts:908-920`). No 56/60 lb bushel basis is mixed into the sunflower price - only the oilseed 28-32 lb/bu test weight is used for elevator per-bushel fees.
- The buyer cannot use a caller-supplied price: `priceCentsPerUnit` is reported as an ignored argument in the sale tools.
- `CONTRACT_DISCOUNTED_CROPS` includes sunflower, so an unsigned programme lot is priced at 0.8x spot instead of the oil premium.

## Gaps

- SUF-07 (Low): the no-catalog `DEFAULT_PRICE_PROFILES.sunflower.basePriceCents` literal is 2,000, which does not match the catalog 25c/lb. Live runs override it from the catalog (`scenario.ts:637-644`), so this only affects fallback paths.
