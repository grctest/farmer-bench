# Stage 3 - Lameness pressure

Wet months, footbath upkeep, and `checkBarnHygiene`.

## What works

- The wet-month footbath requirement is real: `wetMonth` triggers a
  0.25/day health penalty when the last footbath is missing or older than
  `FOOTBATH_INTERVAL_DAYS` = 21 (`livestock-husbandry.ts:904-918`).
- `lamenessScoreForHerd` (`livestock-husbandry.ts:2136-2170`) is a bounded
  0..3 score from a stale footbath in the wet, crowding past the housing cap,
  and poor health/disease; at `LAMENESS_CULL_SCORE` = 2 it applies a 0.25 health
  penalty and a notice naming the paid footbath (`herdDiscipline` at
  `livestock-husbandry.ts:547-563`).
- `checkBarnHygiene` (`predation.ts:789-824`) is a paid, real mutation: it
  charges `BARN_HYGIENE_COST_CENTS` plus bedding/clean care costs, stamps the
  bedding and clean care tasks, and sets `beddingConditionPct: 95` and a seeded
  `pestCount` on the herd's predation seam.
- `applyPenRemediation` (`livestock-husbandry.ts:2178+`) is a second paid
  hygiene path that restores bedding condition to 95.

## What is broken or missing

1. **Barn hygiene never reaches lameness or husbandry penalties.**
   `checkBarnHygiene` mutates only `herd.predation` (`predation.ts:816-821`);
   `lamenessScoreForHerd` reads only footbath age, density and health
   (`livestock-husbandry.ts:2156-2168`), and `herdDiscipline` never reads
   bedding condition or pest count. Keeping the barn clean therefore does not
   limit the fly/lameness penalties this lens is about. Severity: Medium.
2. **Wet month is a single wet day.** `wetMonth: weather.precipMm > 3`
   (`livestock-husbandry.ts:418, 440`) - one 4 mm day adds the footbath
   requirement and one dry day inside a wet spell removes it; there is no
   monthly or trailing window. Severity: Low.
3. **The per-herd lameness path is skipped whenever a parasite programme
   exists.** The caller is gated on `programme === undefined`
   (`livestock-husbandry.ts:550-551`), so an agent who buys a footbath never
   sees `lamenessScoreForHerd` run, even if the footbath is stale.

## Fixes

- Pass `herd.predation?.beddingConditionPct` and `pestCount` into
  `lamenessScoreForHerd` (for example +1 when bedding < 60 or pests >= 5) and
  add a small health term in `herdDiscipline`; keep the existing predation
  uses.
- Derive wetness from a persisted trailing 7/30-day precipitation window (or
  humidity plus soil moisture) and publish it.
- Run the lameness score for all ruminants, and let the programme penalty be
  additive (or de-duplicate by cause) instead of skipping the per-herd path.
