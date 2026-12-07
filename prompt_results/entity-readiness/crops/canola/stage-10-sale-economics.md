# Stage 10 - Sale economics by quality grade (canola)

**Stage question:** Does a 1,050c/bu spot settle from persisted truth at every outlet, with no caller price, grade/moisture/identity gates enforced, no phantom legume credit, and a specialty oil premium only after its oil/identity thresholds?

**Evidence base:** source-only (no runtime probe).

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass (`sell_spot`, `sell_product` redirect, `sell_specialty`, channel tools) | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass (grade haircut, docks, standing, IP premium) | source-verified |
| Observable & recoverable | Pass (refusal reasons + disposal) | source-verified |
| Settled & durable | Pass (post once through the ledger) | source-verified |
| Repeatable & economical | N/A (year economics in stage 13) | source-only |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| Spot reference 1,050c/bu | `src/farmbench/catalog/data/crops/canola.json:64-68` | source-verified | present |
| `settledLotPriceCents` single authority | `src/farmbench/engine/market-sale-paths.ts:474` | source-verified | live |
| Caller price ignored | `src/farmbench/engine/market-sale-paths.ts:474-720`; sale tools report ignored args | source-verified | present |
| `buildSettlementTicket` | `src/farmbench/engine/elevator.ts:916` | source-verified | live |
| Severe-moisture gate 13% at the canola profile | `src/farmbench/tools/registry/markets-tool-sell-spot.ts:460-499` | source-verified | live |
| Drying fee and shrink on the 50 lb/bu basis | `markets-tool-sell-spot.ts:470-530`; `src/farmbench/engine/elevator.ts:209` | source-verified | live |
| Specialty outlet uses persisted gates | `src/farmbench/tools/registry/markets-specialty.ts:1230-1380` | source-verified | live |
| IP premium per bushel | `markets-specialty.ts:1346-1362`; `src/farmbench/engine/specialty-contracts.ts#ipPremiumCents` | source-verified | live |
| `canola_oil` programme premium 120c/bu, oil-quality spec, 2% off-type | `src/farmbench/engine/specialty-contracts.ts:923-942` | source-verified | present |
| Unsigned canola oil lot - note: canola is **not** in `CONTRACT_DISCOUNTED_CROPS` | `src/farmbench/engine/timing-curves.ts:1041-1065` | source-verified | see note |
| `specialtyCropEconomicsBand` per crop | `src/farmbench/engine/crop-quality.ts:1800` | source-verified | present |
| Buyer standing moves price | `src/farmbench/engine/market-sale-paths.ts` (`reputationPriceMultiplier` in `settledLotPriceCents`) | source-verified | live |

## End-to-end trace

`sell_spot` / `sell_product` / `sell_specialty` -> lot lookup -> handling profile -> severe gate -> drying fee/shrink -> `settledLotPriceCents` (grade, mycotoxin, refusal, standing) -> `buildSettlementTicket` -> `postLedgerEntry` -> cash.

## Source-verified specifics

- Canola is a bushel lot with a bushel price, so no pound/bushel conversion is needed at sale.
- No phantom legume credit inflates the economics: the +2% quality credit and any legume N credit are excluded for canola (stage 02/03).
- The buyer cannot use a caller-supplied price.

## Gaps / note

- Unlike sunflower, canola is **not** in `CONTRACT_DISCOUNTED_CROPS`, so `contractSettlementMode('canola', false)` returns `contract`, not the 0.8 fallback. The `canola_oil` programme's unpaid-premium behaviour therefore depends on the specialty tool's identity gates rather than the shared fallback set. I could not confirm in source that an unsigned canola oil lot is priced down consistently with sunflower; recorded as an open question in verification.md rather than a finding.
- CAN-05 (Low): the no-catalog fallback profile is 1,800, not 1,050.
