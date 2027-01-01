# Stage 09 — When to sell or cull, and price by quality

Evidence class: `source-verified` (2026-12-28). Verdict: **Fully functional (source)** with a low constant-drift finding (SH-08).

## What is expected

A ewe becomes a `lame_ewe` cull at BCS ≤ 2, health < 75 or disease; a healthy lamb reaches market near 55 kg. `cullClassForHerd` decides eligibility from persisted state. Selling a lamb too early (below wean/market) forfeits value; holding too long wastes feed at FCR 5. Culling a ewe too early loses future lambs; too late wastes feed. Price is by graded lb for lamb (180¢) and wool (113¢); no outlet lets the caller override grade or price, including during withdrawal.

## Evidence matrix

| Gate | Observation | Source symbol | Evidence |
|---|---|---|---|
| Exposed | `manage_livestock action=sell`; `cull_livestock`; `send_to_processing`; `sell_product` (wool/lamb lots) | `registry-livestock.ts`; `animal-care.ts:997`; `markets.ts` | source-verified |
| Reachable | `cullClassForHerd` sheep branch: `aged = age >= 2190`, lame = aged OR condition ≤ 2 OR health < 75 OR disease OR lamenessScore ≥ 2 → `lame_ewe` | `livestock-cohorts.ts:1695–1725` | source-verified |
| Reachable | `weanEligibility` sheep min age 90 d, min weight 35% of 55 kg = 19.25 kg; `weanedSaleProductId('sheep') = 'lamb'` | `livestock-growth.ts:260–282` | source-verified |
| Reachable | Cull price: `defaultCullPriceCentsPerHead` uses 80 kg default weight × `DEFAULT_CULL_PRICE_CENTS_PER_KG.sheep (397)` × condition factor `0.6 + (BCS−1)/4×0.4` | `livestock-breeding.ts:113,133`; `cullValueCents` | source-verified |
| Executed | `livestockSaleGate` gates every live outlet: clinical sickness, standstill, quarantine, material vector, withdrawal, deadstock, certificate | `livestock-sale-gate.ts:494` | source-verified |
| Executed | Lamb processing `cull_livestock` derives grade from `sheepCarcassGradeForHerd`; caller grade/weight labels ignored | `animal-care.ts` ~1395–1445 | source-verified |
| Executed | `processorDeliveryAcceptance` enforces weight bounds, welfare floor, withdrawal/quarantine/clinical sick, slot capacity | `livestock-processing.ts:1006` | source-verified |
| Effective | Price uses graded lb: lamb from catalog 180 ¢/lb × grade multiplier; wool from 113 ¢/lb × grade multiplier; graded lot value carried into `sell_product` | `catalog/data/products/livestock.json`; `market-sale-paths.ts#settledLotPriceCents` | source-verified |
| Effective | Late-sale feed waste applies a bounded 5% haircut (`PROCESSOR_LATE_SALE_DISCOUNT_SHARE`) when a batch is held past the market window | `liveSaleGate`/`applyLateSaleDiscountCents` (`livestock-processing.ts:490`) | source-verified |
| Observable | `get_herd_status` / `get_cull_quote` publish cull class, months late and enabling tool | `registry-livestock.ts#cullQuoteForHerd` | source-verified |
| Settled | Live sale: cash + book-value removal via `livestockSaleBookValueEntries`; product sale posts gross margin; both once-keyed | `liveSales`/`sellLivestock` in `livestock-sale-gate.ts`/registry | source-verified |
| Durable | Withdrawals and clinical-sickness block until cleared; dead animals blocked via `DEADSTOCK_NOT_SALEABLE` | `livestock-sale-gate.ts` ~740 | source-verified |
| Repeatable | Cull class updates as condition/health recover; lambs can be kept to 55 kg then sold | `cullClassForHerd`, `weightAtAgeKg` | source-verified |

## Best versus worst timing

- **Lamb:** holding to ~55 kg (150 d) maximizes lamb value; selling below wean weight forfeits value; holding far past market weight wastes feed at FCR 5 and can trigger the late-sale haircut. The `lateSale` flag is derived from persisted age/weight, not a caller label.
- **Ewe:** a ewe with BCS ≤ 2, health < 75, disease, lameness ≥ 2 or age ≥ 2,190 is `lame_ewe`; selling too early gives up future lamb crops (replacement 0.2, litter 1.5); selling too late wastes feed on a lame animal.
- **Withdrawal/grade override:** no outlet accepts a caller grade or price; the lot grade and the sale gate are derived from persisted state.

## Findings

- **SH-08 (Low):** `cullClassForHerd` sheep branch hard-codes `2190` instead of `SPECIES_GROWTH_CURVES.sheep.lifespanDays`. It matches today; drag-free after fix.

## Post-remediation status (2026-12-30)

SH-08 is implemented and verified in `tests/unit/entity-readiness/animals-sheep.test.ts`: the sheep cull branch reads `SPECIES_GROWTH_CURVES['sheep']?.lifespanDays ?? 2190`, and mutating the curve moves the `lame_ewe` threshold. Verdict for this stage: **Fully functional (technical support)**.

## Required verification

A fixed-seed probe should confirm a low-BCS ewe reports `lame_ewe`, a healthy lamb below 19 kg is refused as not weanable/underweight, and a withdrawn ewe cannot be sold through `manage_livestock sell`, `cull_livestock`, or `send_to_processing`.
