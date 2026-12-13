# Stage 7 - Profit

Goal: a fixed-seed 365-day year rewards protecting young stock and punishes neglect through
losses - or neonatal protection is cosmetic.

## What the source supports

- Protection is not cosmetic: cold-wet exposure cuts output up to 30% and kills a share of
  newborns; a chilled creep loses at least 25% of piglets; a cold brooder kills 2% and
  costs 3 health. Protection is cheap relative to those losses: brooder change 3,000,
  creep 2,000, shelter from 8,000 cents, plus bedding and colostrum.
- The agent has real levers: shelter kind, brooder temperature, creep warmth, dry bedding,
  colostrum, housing capacity and welfare. Each mutates persisted state and most post a
  ledger entry.
- Losses are settled as integer head and value write-offs, so they hit NAV, not just a
  counter.

## What blocks a clean profit claim

- The brooder chore is self-defeating for most ages (CN-01), so the obvious "do the chore"
  strategy can lose money.
- Tracked cohorts are unprotected by settlement (CN-02), so the payoff of protecting them
  is not realized even though the alert says it should be.
- Bedding windows disagree (CN-03) and a never-bedded herd escapes the winter debit
  (CN-04), so the cost of bedding is applied unevenly.
- Brooder/creep settings are not readable (CN-09) and creep warmth has no capacity or
  operating cost (CN-05), so the true cost of protection is understated.
- No runtime probe or full-year evaluation was authorized: whether protection nets
  positive is **not re-probed**. The honest verdict is "real loss and real cost, net payoff
  undemonstrated".

## Evidence

`src/farmbench/engine/livestock-ration.ts#assessColdWetNewborn` (1273-1328),
`#assessBrooder` (662-690), `#assessCreepZone` (692-716),
`src/farmbench/engine/livestock-husbandry.ts#herdDiscipline` (452-620),
`src/farmbench/tools/livestock/registry-livestock-husbandry.ts` (1195-1290),
`src/farmbench/tools/livestock/registry-livestock-followups.ts#shelterFollowup`
(967-1036).
