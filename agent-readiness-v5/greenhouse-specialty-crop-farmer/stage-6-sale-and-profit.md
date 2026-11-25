# Stage 6 — Sale and profit

## Intent and design references

`prompts/07-greenhouse-specialty-crop-farmer.md` §3.6 requires direct/CSA/food-hub or specialty premium sale from a graded lot and a fixed-seed 365-day answer on structure + line capital and energy. Design references are `lat.md/marketing-channels#Direct channels`, `lat.md/marketing-channels#Specialty contracts`, `lat.md/enterprise-economics#Chains and sale paths`, `lat.md/scoring#NAV and outcomes`, and `lat.md/validity-evidence#Baselines`.

## Public sale routes

- `sell_direct` is registered in `src/farmbench/tools/registry/market-channels.ts:243-695`, `phase: 'M/A/E'`.
- `sign_specialty_contract`, `file_specialty_document`, `sample_lot`, `record_isolation` and `settle_specialty_contract` are registered in `src/farmbench/tools/registry/markets-specialty.ts:345-1297`.
- `sell_spot` is registered in `src/farmbench/tools/registry/markets-tool-sell-spot.ts:103-673`, `phase: 'E'`.

## Direct sale

**Works — source-verified.**

For produce, `sell_direct` resolves channel/crop/certification, daily capacity and standing, computes `settledLotPriceCents`, calls `sellSpotLot`, posts labour and updates standing/capacity (`market-channels.ts:269-413`, `:545-685`). Grade `A` has zero grade discount and an explicit premium signal (`src/farmbench/engine/market-sale-paths.ts:22-37`, `:109-193`), so a postharvest lot's settled value can reach cash. This preserves prior G6.

Channel facts (`src/farmbench/catalog/data/markets/markets.json:43-100`):

| Channel | Accepted protected-relevant crops | Premium | Daily capacity | Certification |
|---|---|---:|---:|---|
| `direct_local` | pumpkin, potato, sunflower | none published | unbounded | none |
| `direct_csa` | pumpkin, potato, sunflower, dry bean, corn, soybean, alfalfa | 22% × standing | 600 | none |
| `food_hub` | potato, pumpkin, sunflower, dry bean, corn, soybean, etc. | 8% × standing | 2,500 | `local_csa` |

`local_csa` has zero transition years (`src/farmbench/catalog/data/certifications/certifications.json:57-67`), so food-hub access is reachable in one season after application and one record. Direct sale is a real cash path.

**Open — V5-G17.** Capacity is all-or-nothing: the handler rejects a quantity larger than the remaining daily cap and does not offer partial sale or name alternatives (`market-channels.ts:399-413`). For example, 80,000 lb of dry beans at the catalog ceiling needs about 134 CSA selling days or 32 food-hub days; a September/October harvest leaves limited horizon. A 4,000 kg wash/pack output exceeds CSA's 600-unit cap in one call.

## Specialty premium sale

**Broken for postharvest-graded lots — V5-G09.**

`processHarvestLot` copies only `seedLotId` from the raw lot and changes the ID (`src/farmbench/engine/postharvest.ts:229-237`). Normal harvest lots do not carry `seedLotId` (`src/farmbench/engine/harvest.ts:5-17`, `:407-419`; `crop-completion.ts:1100-1185`). `seedChainForLot` recovers provenance by matching `L-${order.id}` or `seedLotId` (`markets-specialty.ts:208-247`), so a graded lot loses the plant/harvest chain. `deriveIdentityRecord` then cannot populate approved SKU, isolation or off-type evidence (`markets-specialty.ts:250-340`), and `specialtyIdentityGates` fails closed (`src/farmbench/engine/specialty-contracts.ts:760-809`).

In addition, published specialty programmes are IP corn/soybean, malting barley, high-oleic soybean and ethanol processor (`specialty-contracts.ts:584-693`); none is a protected high-value produce programme. Direct sale is therefore the only current graded-lot premium path for the persona.

`settle_specialty_contract` also lacks the `lienSaleGuard` used by direct/spot sale, although the lender module currently states that no pledge writer exists (`src/farmbench/engine/lender.ts:482-496`). This is a future-risk seam, not a currently reachable pledge bypass.

## Source-derived 365-day feasibility

Canonical opening: $100,000 cash, one 40-acre field, no protected structure (`src/farmbench/engine/scenario.ts:37-39`, `:431-446`, `:479-500`). The following are catalog-ceiling arithmetic, not realized yields or seed-1 outcomes.

| Path | 40-ac catalog gross ceiling | Capital comparison | Source-only conclusion |
|---|---:|---|---|
| High tunnel + dry beans + grader | $28,000 | $24,000 + $5,000 = $29,000 before seed/fertilizer/energy | Even perfect yield cannot repay the two capital assets. |
| Greenhouse + sunflowers | $22,000 | $60,000 before line/inputs | Cannot repay greenhouse capital at catalog ceiling. |
| High tunnel + pumpkins | $40,000 | $24,000 before line/inputs | Gross could repay, but V5-G01 blocks harvest. |
| Nursery + potatoes + used harvester | up to $264,000 | $18,000 + $35,700 + line; normal seed about $24,640 and N about $4,400 | Plausible gross path, but requires normal planting rather than the broken full-field transplant path; actual yield/cash unobserved. |

Sources: crop catalog `yield_ceiling`/`base_price` rows; `src/farmbench/catalog/data/products/seed.json:182-196`; `src/farmbench/catalog/data/products/fertilizer.json:5-11`; used potato harvester price `src/farmbench/catalog/data/equipment.json:746-770`.

The starting lease is also economically misleading: catalog rent is $225/ac, but `buildStartingState` computes annual rent as `rate × acres × 0.12` (`scenario.ts:305-332`), charging **$1,080/year** rather than $9,000. No source comment explains the 0.12 factor. Household draw is explicitly zero (`scenario.ts:39`, `:483-488`). These choices make profit easier and must be disclosed or corrected before a protected-pure payback claim.

## Postharvest operating arithmetic

Using correct kg conversion and current catalog prices:

| Crop | Price ¢/kg | Wash-pack net ¢/kg | Hydro net | Forced-air net | Grader net |
|---|---:|---:|---:|---:|---:|
| Pumpkin | 8.82 | −23.72 | −10.04 | −9.72 | −11.49 |
| Potato | 26.45 | −21.17 | −8.12 | −8.15 | −8.47 |
| Dry bean | 77.16 | −13.84 | −2.61 | −3.63 | +0.21 |
| Sunflower | 55.12 | −17.03 | −5.00 | −5.59 | −3.56 |
| Corn | 18.11 | −22.38 | −9.03 | −8.89 | −9.90 |
| Soybean | 42.25 | −18.89 | −6.40 | −6.74 | −5.77 |

Formula and line constants are in Stage 5. These are manual unit-corrected operating contributions before capital. The current code's native-unit mistake is what makes some root/grain lines appear lucrative.

## Committed baseline and profit evidence

`docs/reference/scripted-year-baseline.json:14-44` currently records:

| Seed | Profit | Profitable |
|---|---:|---|
| 1 | −470,673¢ | false |
| 2 | +883,993¢ | true |
| 3 | +1,511,275¢ | true |

This is **committed-artifact evidence**, not recomputed here. It is the generic `scripted_farm_year`, not a protected-pure driver. `scripts/check-reference-year.ts:39-88` source-verifies bidirectional profitability flags and numeric/hash drift when executed; it was not run.

Root `README.md:3` and `lat.md/validity-evidence.md:11` still publish older numbers (−478,835 / +945,707 / +1,469,650), so prior G5/G16 prose is stale relative to the current artifact.

## Exact fixes

- **V5-G09:** preserve `harvestReport`, `specialtyIdentity`, seed lineage, storage/quality metadata and a stable source-lot link on graded lots; let `sample_lot` resolve the source chain. Add an actual protected-produce specialty programme if that channel is intended.
- **V5-G17:** support partial direct sales, expose remaining capacity per channel/line in status/observation, and return alternate channel/spot guidance on `CAPACITY_EXCEEDED`.
- **V5-G08:** correct units first, then calibrate postharvest labour, energy, premiums, trim and capital against external data.
- **V5-G10:** remove or explicitly justify the 0.12 starting-rent factor; add a protected-specialty lifecycle driver/reference artifact with full capital, energy, input, harvest, processing and sale costs. Do not claim profitability from the generic baseline.
- **V5-G20:** update or generate baseline prose from the committed JSON and fix the stale script comment.

## Stage verdict

**Not fully functional as a profitable full loop.** Direct sale is real and reachable, but specialty graded-lot identity is broken, channel capacity can strand output, postharvest economics are invalid, and no protected-pure 365-day payback is demonstrated.
