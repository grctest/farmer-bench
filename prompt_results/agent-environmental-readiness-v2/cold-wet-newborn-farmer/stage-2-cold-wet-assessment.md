# Stage 2 - Cold-wet assessment

Goal: `assessColdWetNewborn` detects wet-cold conditions and returns risk flags the rest of
the loop can act on.

## What works

- `livestock-ration.ts#assessColdWetNewborn` is pure and bounded. It combines:
  - `shelterFactor`: barn 0, shelter 0.25, windbreak 0.55, open 1;
  - `wetFactor`: 0.4 when bedding is dry, 1 otherwise;
  - `coldFactor`: 0 at >= 10 C, 0.4 at 0..10 C, 0.7 at -10..0 C, 1 below -10 C;
  - `rainFactor`: 0.3 when dry, 0.6 under 5 mm, 1 above.
- It returns `SHELTER_OK` below exposure 0.1, otherwise `COLD_WET_RISK` with
  `healthPenalty = exposure * 2`, `newbornLossShare = min(0.3, exposure * 0.3)` only when
  `newborn`, and `outputMultiplier = 1 - min(0.3, exposure * 0.25)`, plus a readable note.
- The Night tick consumes it in `herdDiscipline` (cold-wet block): health penalty, gain and
  yield multipliers, and a newborn head loss bounded by the cohort head.
- Alerts use the same function for the `newborn:cold_wet` warning.

## What is broken or missing

- **The assessment is only reached for newborns on the daysSinceBirth path.** The tick's
  `newborn` flag is `calved || daysSinceBirth <= 7`; a tracked cohort (`colostrum.newborns
  > 0`) without `daysSinceBirth` is assessed with `newborn: false` (or skipped when
  `shelterKind` is undefined), so `newbornLossShare` is never applied while the alert calls
  it with `newborn: true`. See CN-02.
- **Missing weather fails open.** `tMinC` defaults to `10` and `precipMm` to `0` when not
  supplied, which drives `coldFactor` and `rainFactor` to zero. An unavailable weather read
  therefore reports low exposure instead of unknown. See CN-08.
- `beddingDry: undefined` is treated as damp (`dryBedding = input.beddingDry === true`),
  which is the conservative choice for cold-wet but conflicts with the winter-shortfall
  path treating a never-bedded herd as exempt (Stage 3).
- The exposure formula is a product of provisional factors with no calibration tag in the
  return value; the agent cannot tell how much to trust it.

## Evidence

`src/farmbench/engine/livestock-ration.ts#assessColdWetNewborn` (1273-1328),
`src/farmbench/engine/livestock-husbandry.ts#herdDiscipline` (565-592),
`src/farmbench/engine/observe-alerts.ts` (1665-1695).
