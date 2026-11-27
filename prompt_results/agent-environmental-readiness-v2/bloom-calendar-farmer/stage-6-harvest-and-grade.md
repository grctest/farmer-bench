# Stage 6 — Harvest and grade (bloom-calendar)

**Status: working.** Bloom-driven flow changes extractable honey, lot grade and settlement.

## Design intent

`lat.md/enterprise-economics.md#Apiary quality` and `lat.md/tool-domains.md#Bee and apiary actions` define the grade/extraction/harvest chain.

## What works

- `harvestCapacity` (`apiary-quality.ts:763-795`) gates extraction/storage; `extractionLabour` (`:178-200`) posts real labour cost; `manageBees` routes `harvest`, `grade`, `extraction_plan` and `storage` (`tools/livestock/registry-livestock-bees.ts:72-87`).
- `harvestApiaryHoney` grades from live moisture/purity/residue/smoke and storage quality (`registry-apiary-harvest.ts:168-234`), mints a graded lot with `valueCents = base × multiplier` (`:317-329`) and posts ledger/chain-audit rows (`:283-312`).
- Bloom-derived floral purity (`bees-winter-storage.ts:115-116`) flows into the grade, so aligning to anthesis yields A honey while mowing a bloom field can push the lot toward B/C. Sale applies the grade multiplier to cash (`registry-livestock-sales.ts:316-346`).

## What is broken / missing

- `crystallized` is still a caller-supplied boolean at harvest (`registry-apiary-harvest.ts:168`), while storage quality derives it internally (`apiary-quality.ts:327`), so the two can disagree.
- The honey sale is also subject to withdrawal/buyer gates (`registry-livestock-sales.ts:573-665`), which the bloom-only persona must satisfy separately.

## How to fix

Derive `crystallized` from persisted storage state and surface the grade breakdown (moisture, purity, storage) in the harvest result so the bloom→grade link is auditable.
