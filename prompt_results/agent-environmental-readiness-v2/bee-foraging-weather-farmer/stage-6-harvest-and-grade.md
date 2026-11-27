# Stage 6 — Harvest and grade (bee-foraging-weather)

**Status: working.** Weather-depressed nectar reduces extractable honey, grade and settled lot value.

## Design intent

`lat.md/enterprise-economics.md#Apiary quality` documents honey grading, extraction labour and buyer channels; `lat.md/tool-domains.md#Bee and apiary actions` lists the `manage_bees` harvest/grade/extraction actions.

## What works

- `manageBees` routes `harvest` to `harvestApiaryHoney` (`src/farmbench/tools/livestock/registry-livestock-bees.ts:87`) alongside `grade`, `extraction`, `storage`, `forage` and `standing` (`:72-85`).
- `harvestCapacity` (`apiary-quality.ts:763-795`) caps harvestable kg by booked extraction/storage defaults; `extractionLabour` (`apiary-quality.ts:178-200`, `HONEY_EXTRACTION_KG_PER_WORKER_DAY = 200` at `:12`) posts real labour cost (`registry-apiary-harvest.ts:150-161, 298-312`).
- The lot is graded from live moisture/purity/residue/smoke and worst-of storage grade (`registry-apiary-harvest.ts:168-234`), with `valueCents = baseValueCents × lotGradeMultiplier` (`:234`) and `grade` stamped on the minted lot (`:317-329`). Chain audit rows are appended (`:283-295`).
- Sale reads the lot grade and apiary honey multiplier into cash (`registry-livestock-sales.ts:316-346, 704-710`), and a live treatment withdrawal blocks the sale outright (`:573-585`). Buyer standing applies a channel cap and premium (`:599-665`).

## What is broken / missing

- `harvestApiaryHoney` returns `CAPACITY_EXCEEDED` when extraction/storage bind but still mints the lot (`registry-apiary-harvest.ts:345-350`); the agent must read `unharvestedKg`/`capacityBound` to understand the partial result.
- `crystallized` is a caller-supplied flag at harvest (`registry-apiary-harvest.ts:168`), while storage quality derives crystallization from stored temperature and days (`apiary-quality.ts:327`); the two grade paths can disagree.

## How to fix

Make partial harvest explicit in the result code/data (e.g. `PARTIAL` with minted lot id) and derive `crystallized` from persisted storage state rather than a caller flag.
