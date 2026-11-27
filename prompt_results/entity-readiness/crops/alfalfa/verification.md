# Verification — Alfalfa (alfalfa)

All checks below are **source-verified** direct reads of the current repository. No runtime probe was run, so no success path is claimed.

## Symbols verified present and wired

- `catalog/schemas.ts:56-60` CROP_IDS includes `alfalfa`; `catalog/crops.ts:207-217` SPECIALTY_CROP_IDS includes alfalfa.
- `catalog/data/crops/alfalfa.json:2-84` name, 5/30 C per_cut 1000 C-days, 8/10-9/10 window, 17.5 lb/ac, 0.5 stand fraction, 25 L/ha, harvest months [5,6,8,9], 6 t/ac, null N reference and credit, 15,000c/t.
- `catalog/seed-populations.ts:69,106-110,219-260` alfalfa 200,000 seeds/lb and 1.5-6M acceptance band.
- `engine/timing-curves.ts:126-133` alfalfa planting slope optimum 237, 5 C gate; `:915` day 250 deadline.
- `engine/crop-quality.ts:513-531` alfalfaEstablishmentFactor uses population, seedbed moisture and late planting; `:534-537` stand-age factor; `:540-560` forage quality US No.1 >=0.85, US No.2 >=0.7, else sample.
- `engine/crop-quality.ts:600-616` preceding soybean/alfalfa/cover_mix yields x1.02 successor quality; `:1386-1407` rotationWeedPressure subtracts 0.05 after a legume.
- `engine/forage.ts` FORAGE_CROPS/FORAGE_STORAGE, `lat.md/crops.md:99-101` documents 18% target, 15-18% safe, 20-30% cut, wet-bale combustion and barn/field/bag/bunker capacity; `engine/crop-quality.ts:1092-1125` forage-class Night decay with 22% moisture multiplier and sample regrade.
- `engine/agronomy.ts:1597-1603` Night advanceStoredCropQuality caller.
- `engine/crop-completion.ts:961` alfalfaEstablishmentFactor at planting; `:1349,1667` settleCropNutrientsAtHarvest at completion.
- `engine/nutrient-recommendations.ts:253-262` legumeNitrogenCreditLbAc for alfalfa successors.

## Stale, absent or mis-cited symbols

- `alfalfaStandAgeFactor` uses 0.12/year, not the prompt's 0.08 (AF-01).
- `alfalfa.json#base_price` is 15,000c/t, not 20,000c/t (AF-02).
- Alfalfa has no RMA profile; day 250 is a non-RMA advisory deadline (AF-03).
- No absent symbols: alfalfa is catalogued in all 17 CROP_IDS.

## Not verified

- No fixed-seed dispatcher run, no Night/tick execution, no live model provider.
- No claim that a ledger/NAV posting succeeds at runtime; only that callers and invariants exist in source.
- `lat check` was not used to validate this audit's claims; `lat.md/` was read but not modified.
