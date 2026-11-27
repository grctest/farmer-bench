# Stage 6 — Harvest and grade (drought-heat-at-bloom)

**Status: working.** Drought-depressed nectar changes extractable honey and cash.

## Design intent

`lat.md/enterprise-economics.md#Apiary quality` and prompt §3.6 require drought-depressed nectar to change extractable honey, grade and settlement.

## What works

- Daily honey gain reduced by drought desiccation accumulates on the colony (`src/farmbench/engine/bees.ts:949-974`); `harvestApiaryHoney` computes harvestable kg through `harvestCapacity` (`apiary-quality.ts:763-795`) and posts extraction labour via `extractionLabour` (`:178-200`).
- The lot's `valueCents` is `base × lotGradeMultiplier` (`registry-apiary-harvest.ts:214-234, 317-329`), with grade from moisture/purity/residue/smoke and storage quality. Sale applies grade + buyer standing to cash (`registry-livestock-sales.ts:316-346, 573-665`).
- Honey grade contributes a signed NAV adjustment (`scoring.ts:343-360`).

## What is broken / missing

- Drought only *scales* honey through the forage index; there is no drought-specific lot attribute or grade effect (e.g. concentrated nectar changing moisture), so the grade channel is unaffected by drought except through volume.
- `harvestApiaryHoney` returns `CAPACITY_EXCEEDED` while still minting the lot, which can confuse a drought-season agent reading only the result code.

## How to fix

Document that drought acts through volume, not grade; make partial-harvest result codes explicit; optionally model drought-concentrated nectar moisture in `honeyFloralPurityPct`/`honeyMoisturePct` (`bees-winter-storage.ts:112-116`).
