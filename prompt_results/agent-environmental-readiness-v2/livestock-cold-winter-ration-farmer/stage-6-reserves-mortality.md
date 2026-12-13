# Stage 6 - Reserves and mortality

Goal: `reserveCoverageDays` and `dailyMortality` react to cold-driven demand raises, so
reserves are consumed and losses settle.

## What works

- `livestock-tick.ts` raises `feedNeedPerHead` for winter/cold, and `herdSufficiency`
  computes feed/water sufficiency from pasture plus usable reserve against that need.
- `livestock-reserves.ts#dailyMortality` starts at 0.0002/day and adds starvation, thirst,
  condition, health, thermal, crowding, disease, age, missed-colostrum and deficiency
  terms, returning an expected rate plus integer head loss; `#conditionDrift` subtracts up
  to 0.25 for feed and 0.35 for water shortfall plus thermal and disease.
- `settleMortality` posts integer head loss and mortality debt through the ledger, and
  `reserveCoverageDays` projects days of cover (infinite at zero need, reported as 999).
- Water freezing cuts the usable share (`waterFreezeFraction`, up to 75% below -5 C and
  all below -15 C unless heated), which reduces water sufficiency and raises mortality.
- `COLD_STRESS_DANGER` and `HERD_ATTRITION` notices precede or accompany the loss.

## What is broken or missing

- **The status cover-days read uses baseline feed, not winter-uplifted need.**
  `get_herd_status` calls `reserveQualityReport` with `dailyFeedKg: animal.daily_feed_kg_per_head`
  (foundation.ts 363-370), not the winter ration or cold uplift the tick settles. In
  winter the agent sees longer cover than it has, then runs short. See CW-07.
- **The water status read is regime-blind and falls back to +10 C** (CW-05), so the frozen
  share the agent plans with can differ from the tick's.
- **Confined herds are projected with heated water but settled without it** (CW-01), which
  can turn a projected-safe reserve into a thirst loss.
- `dailyMortality` rounds head loss up only at rates >= 0.5, so small cold-driven rates
  accumulate as debt rather than visible head loss in one night; the debt is carried and
  settled later, which is correct but makes a single night look harmless.

## Evidence

`src/farmbench/engine/livestock-reserves.ts#reserveCoverageDays` (274-286),
`#dailyMortality` (196-260), `#conditionDrift` (138-190),
`src/farmbench/engine/livestock-tick.ts#herdSufficiency` wiring (1398-1520),
`src/farmbench/engine/livestock-tick-helpers.ts#settleMortality`,
`src/farmbench/tools/registry/foundation.ts#herdStatus` (363-370).
