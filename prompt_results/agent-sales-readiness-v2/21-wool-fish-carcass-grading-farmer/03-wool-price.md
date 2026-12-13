# Stage 3 - Wool price: is `WOOL_CENTS_PER_LB` applied to a settled payment?

## What the loop needs

The published wool rate should be the rate the agent is actually paid, consistently with the catalog.

## Source trace

`src/farmbench/engine/animal-enterprises.ts#WOOL_CENTS_PER_LB` = 113 (line 31). Callers:

- `src/farmbench/engine/animal-enterprises.ts#shearWool:282-296`: `priceCentsPerLb = WOOL_CENTS_PER_LB * gradeMultiplier(grade)` -> `applyWoolClip` (`livestock-husbandry.ts:2037-2119`) books the wool lot `valueCents = woolLb * price` and stamps the grade.
- `src/farmbench/tools/registry/animal-care.ts:635-640`: the `shear` care task uses the same clip authority.

The sale of the wool lot runs through `sellLivestockProduct`, whose base quote is the **catalog** wool price (`livestock.json` 113 c/lb), with the lot grade applied by `settledLotPriceCents`.

## What works

The rate is applied to a real booked value (which is NAV and a sale cost basis) with the grade multiplier, and the wool lot is saleable.

## What is broken or missing

`WOOL_CENTS_PER_LB` and the catalog base price are two independent copies of 113 (F-21-04). `lat.md/catalog-domains.md` says the catalog is the data contract for every price, but the engine constant can drift and the booked lot value would then disagree with the sale quote.

## Fix

Read the wool base price from the catalog where the clip is booked, or derive `WOOL_CENTS_PER_LB` from the loaded catalog with a test pinning equality.
