# Verification - mineral mixes and species safety

## Fixed evidence setup

- Seed **42**, current ruleset (`realism_v1`), opening scenario **standard diversified farm**, horizon **365 days**.
- Runtime **not re-probed**: no dispatcher probe, no test suite, no check chain, no live model provider (no operator authorization in this batch).

## Verified (source-verified)

- Both SKUs load with distinct ids, prices and the same supplier (`src/farmbench/catalog/data/products/feed.json`).
- `order_input` creates a scheduled delivery, posts `prepaid_expenses`/`cash`, and `deliverDueInputOrders` mints `L-PO-...` lots (`src/farmbench/tools/registry/inputs.ts:179-186`; `src/farmbench/engine/input-market.ts:812-914`, `1048-1132`).
- `FEED_COMPOSITION_CATALOG` holds copper 160 for `mineral-mix` (cattle scope) and 0 for `sheep-mineral` (sheep scope) (`src/farmbench/engine/livestock-ration.ts:346-365`).
- `assessCopperPoisoning` is species- and dose-based and returns a 28-day withdrawal (`src/farmbench/engine/livestock-nutrition.ts:531-607`).
- `applyCopperPoisoning` writes health, deaths, value, group treatment or per-head withdrawal stamps (`:764-886`).
- The default feed path refuses cattle mineral on sheep with `FEED_HAZARD_REFUSED` unless `allowHazard` (`src/farmbench/tools/livestock/registry-livestock.ts:726-745`).
- The sale gate blocks on active withdrawal (`src/farmbench/engine/livestock-sale-gate.ts:653-669`; `src/farmbench/engine/livestock-health.ts:201-245`).
- NAV sums herd value, so the death loss reaches NAV (`src/farmbench/engine/scoring.ts:831-834`).
- The minerals action lacks the dose stamp while the feed and Night paths have it (`registry-livestock-followups.ts:744-833`; `registry-livestock.ts:755-773`; `livestock-nutrition.ts:913-965`).
- Copper deaths do not post `livestockWriteOffEntries` (`livestock-nutrition.ts:764-886`; `livestock-value.ts:368-379`).

## Not verified

- Runtime behaviour of any dose, withdrawal clock or sale block.
- Economic value of the mineral programme.
- Any catalog-driven change of copper composition (it is engine-only today).

## Queries used

- `grep` over `src/farmbench` for: `COPPER_MG_PER_KG_CATTLE_MINERAL`, `assessCopperPoisoning`, `COPPER_TOXICITY_WITHDRAWAL_DAYS`, `applyCopperPoisoning`, `copperDoseStampKey`, `MAX_COPPER_DOSE_STAMPS`, `applyNightlyCopperDose`, `FEED_COMPOSITION_CATALOG`, `livestockWriteOffEntries`, `checkLivestockSaleAllowed`.
- Direct reads of `livestock-nutrition.ts`, `livestock-ration.ts`, `registry-livestock.ts`, `registry-livestock-followups.ts`, `livestock-tick.ts`, `livestock-sale-gate.ts`, `livestock-health.ts`, `livestock-value.ts`, `scoring.ts`, `feed.json`.

## Evidence-class summary

| Class | Count |
| --- | --- |
| source-verified | MIN-01, MIN-02, MIN-03 and every stage gate |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

No prior audit finding was relied on for status; the prompt-note F-01 was re-checked against current source and is not open in its stated form (vet entry and withdrawal are now stamped on the `allowHazard` feed path).
