# 106 Stage 5 — Settlement

**Stage verdict: PARTIAL.** Both enterprises settle exactly once and NAV
holds them without double credit (resolved item re-verified), but the fruit
side cannot be reached inside 365 days for standard crops (F106-01) and
never receives the pollination input (F106-03).

## Evidence matrix

| Gate | Evidence (source-verified) | Exact symbol |
|---|---|---|
| Exposed | `harvest_perennial_block` (M/A/E), `sell_perennial_fruit`, `get_perennial_status`, `get_perennial_profiles` (all `field_work`). Fruit ids are deliberately outside the annual crop catalog; no external quote is consulted. | `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` |
| Reachable | `harvestBlock` refuses `NOT_BEARING` when `clock.yearIndex − establishedYearIndex + 1 < bearingAgeYears` (apple 4, grape 3, peach 3, cherry 5, strawberry 1), `ALREADY_HARVESTED` on a second real yield in a year, `DUPLICATE_LOT` on id reuse (`FRUIT-{fieldId}-{year}`). `get_perennial_status`/`get_perennial_profiles` disclose `yearsToBearing`, `paybackBeyondHorizon`, `noMonetizationPath` — the impossibility is observable, not hidden. | `perennial-blocks.ts#PERENNIAL_PROFILES`, `#harvestBlock`; registry status tool |
| Executed | Grade from `perennialBlockFactor` thresholds (US No.1 ×1 / US No.2 ×0.85 / sample ×0.65); quantity = acres × yield-at-bearing × quality × training factor; strawberry lot carries provisional tag + haircut. Settlement records yield history once (skipped-year backfill is marker-only, no charge). | `harvestBlock`; `perennialBlockFactor` |
| Effective | `sellPerennialFruitLot` settles **at recorded book value** (`revenueCents = lot.valueCents`, balanced `cash`/`crop_sales`), refusing relabelled cooled lots (`INSTANT_SALE_ONLY`), flower bunch lots, liened lots, and `sample`-grade lots (`QUALITY_REFUSED`, paid disposal path exists). Caller price has no entry point. | `perennial-blocks.ts#sellPerennialFruitLot`, `#FRUIT_REFUSED_GRADES`, `#FRUIT_INSTANT_SALE_BASIS` |
| Observable | Harvest returns lot id/qty/grade/value; status tool warns when payback exceeds the horizon; `perennialBlockView` puts age/load/next-tool on field status. | registry tools; `perennialBlockView` |
| Settled/durable (apiary) | Night: delivery settlement `fee × fulfilled × feeFactor` minus deposit already posted; booking settlement flat 25% of contracted colonies. Status flips to `settled` once; invariant re-derives cents. Rent-out credits `custom_work`, rent-in (state-seeded only) debits `contractor_expense`. | `bees.ts` settlement + ledger postings; `invariants-livestock.ts` |
| Settled/durable (NAV) | `computeNav` is the single authority: colonies at `valueCents`, block structure (`PERENNIAL-{fieldId}`, resale = establishment cost) in structures, inventory lot value until sold, then cash — each asset counted once, in holding and forced bases (haircuts in scoring table). No double credit found between apiary fee (`custom_work`) and fruit sale (`crop_sales`): different ledgers, different inventories. | `scoring.ts#computeNav`, `#cropAssetValues`; `perennial-blocks.ts#establishBlock` (structure asset) |
| Repeatable/economical | Second year: biennial factor + one harvest/year guard works *if* bearing. In-horizon repeat is impossible for standard crops (F106-01). Establishment is recoverable as structure resale via `remove_perennial_block`, so NAV does not strand the capital — but no fruit revenue path exists. | `removeBlock`; `harvestBlock` year guard |

## Trace

`establish_perennial_block` → structure asset + block record → (years) →
`harvest_perennial_block` → `FRUIT-…` inventory lot → `sell_perennial_fruit`
→ ledger `cash/crop_sales` → `computeNav`. Apiary branch:
`accept_contract` deposit → Night settlement → `custom_work` → `computeNav`
(colony values). The two branches never share a quantity or price input —
which is precisely why the pollination fee cannot currently buy fruit grade.
