# Stage 3 — Lameness pressure

Wet months, footbath upkeep, `checkBarnHygiene`.

## What works

- `lamenessScoreForHerd` ([[src/farmbench/engine/livestock-husbandry.ts#lamenessScoreForHerd]]) is bounded 0..3, ruminant-only, and scores a stale footbath in the wet, crowding past the cap, and poor health or active disease. A score at or above [[src/farmbench/engine/livestock-husbandry.ts#LAMENESS_CULL_SCORE]] charges [[src/farmbench/engine/livestock-husbandry.ts#LAMENESS_HEALTH_PENALTY]].
- The wet-month footbath-rotation leg in `programmePenalties` charges 0.25/day when the last bath is older than [[src/farmbench/engine/livestock-husbandry.ts#FOOTBATH_INTERVAL_DAYS]].
- `dip_footbath` and the `manage_livestock` footbath action both write a real stamp ([[src/farmbench/engine/livestock-husbandry.ts#recordFootbath]]).

## What is broken or missing

- `recordFootbath` always materialises `herd.parasiteProgramme`. That flips the herd out of the simple lameness branch, which required `score >= 2` for a 0.25 penalty, into the programme branch whose wet-month 0.25 penalty is unconditional. A herd that previously had score 1 (wet + stale bath but low density, healthy) pays more after a footbath than before once 21 days pass.
- `checkBarnHygiene` ([[src/farmbench/engine/predation.ts#checkBarnHygiene]]) does not feed lameness at all: `lamenessScoreForHerd` reads footbath age, wet, density and health/disease, and the programme housing check reads `parasiteProgramme.housingCheckOrdinal`, not `predation.lastHygieneDay`. The hygiene round advertised for pest/lameness control only affects predation introduction and disease multipliers.

## How to fix

Keep the footbath stamp independent of `parasiteProgramme` (or gate the wet penalty by `programmeActive`); feed `lastHygieneDay`/`beddingConditionPct` into lameness and fly pressure. See F-H1 and F-M1.
