# Stage 8 - Products and quality grading

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `sell_product` for eggs/spent hens; `send_to_processing` | source-verified | pass |
| Reachable | Products eggs, spent-hens, manure in the catalog row; `NON_ANIMAL_LIVESTOCK_PRODUCTS` exempts only honey | source-verified | pass |
| Executed | `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` values eggs at `dozens * EGG_CENTS_PER_DOZEN`; `EGG_CENTS_PER_DOZEN` derives from the livestock products catalog with a 320c fallback (`src/farmbench/engine/automation-effects.ts:78`) | source-verified | pass |
| Effective | Free-range egg premium `eggPremiumMultiplierFor('freerange') = 1.12` exists; whether every egg outlet applies it is not proven | source-verified (table) / not re-probed (settlement) | partial |
| Observable | Egg lots carry grade and storage quality; contaminated egg lots are listed by `get_species_status` | source-verified | pass |
| Settled | Withdrawal and lot gates refuse before cash at every outlet (`src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`) | source-verified | pass |
| Repeatable | Floor-egg contamination is refused at every outlet until paid disposal | source-forwarded; not re-probed | unproven |

**Trace.** Night egg accrual -> `productUnits` + egg bucket -> `collect_eggs` books units -> egg lot -> `sell_product` / processor -> sale gate -> cash.

**Verdict.** Partial: unit conversion and the catalog-derived price are live; premium application at every outlet and the "0.85 eggs/hen/day integer-to-dozens" arithmetic were not re-probed. L-F2 (catalogue-derived first-read daily-output row) remains an observability caveat, not a settlement defect.
