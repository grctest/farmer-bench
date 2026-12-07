# Stage 5 — Hygiene

Barn hygiene, penalty settlement, and whether hygiene actions mutate state.

## What works

- `checkBarnHygiene` ([[src/farmbench/engine/predation.ts#checkBarnHygiene]]) charges a real cost, records the `bedding` and `clean` care tasks, sets `beddingConditionPct = 95`, stamps `lastHygieneDay` and refreshes the pest count. It is a genuine state mutation reached through `manage_predation`.
- Bedding dryness feeds the cold/wet newborn and bedding-staleness penalties ([[src/farmbench/engine/livestock-husbandry.ts#herdDiscipline]]), and predation pressure feeds disease introduction.

## What is broken or missing

- The hygiene round does not reduce the fly or lameness penalties it is advertised against (see stage 3). `pestCount` is a fresh random draw `floor(uniform * 6)`, unrelated to prior pests or bedding, so the pest outcome is cosmetic and a cleaned barn can roll more pests than a dirty one.
- There is no hygiene-driven path into `programmePenalties`; the `housingCheck` leg is driven only by the parasite programme stamp.

## How to fix

Derive `pestCount` from bedding condition, density and season, and feed `lastHygieneDay` into the fly/lameness pressure. See F-M1 and F-L1.
