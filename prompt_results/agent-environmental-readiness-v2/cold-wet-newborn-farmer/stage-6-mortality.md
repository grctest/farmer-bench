# Stage 6 - Mortality settlement

Goal: neonatal losses settle against the protection actually in place, and protected and
unprotected cohorts diverge in condition.

## What works

- Head losses from cold-wet, brooder and creep are accumulated in
  `herdDiscipline.headLost` and removed from the herd in the Night tick
  (`headAfterFox`), with notices.
- Missing colostrum feeds `dailyMortality` through `newbornShare` and `neonatalCover`
  (`livestock-reserves.ts#dailyMortality`: uncovered share * 0.02), and the colostrum
  window alert names `give_colostrum`.
- Health and output penalties from cold-wet/brooder/creep flow into `healthPct` and the
  gain/yield multipliers; condition is derived from health and the prior condition offset
  in `herdSufficiency`, so a protected cohort drifts less.
- `bodyConditionScore` maps live/target weight ratios to 1..5, and `nextBcsHistory`
  records the nightly score for tracked herds (14 entries), so the divergence is
  observable over time.
- Dead stock enters the disposal path, with compounding and the published deadline
  (`DISPOSAL_COMPOUND_DEADLINE_DAYS`); welfare scoring (`WELFARE_MINIMUM_STANDARD` = 50)
  feeds processor acceptance.

## What is broken or missing

- Settlement only honours the `daysSinceBirth`/`calved` path; a tracked cohort's loss
  share is computed as zero (CN-02). Protected and unprotected tracked cohorts therefore
  do **not** diverge in the way the view implies.
- The brooder chore's setpoint makes the "protected" cohort colder than the assessment
  wants (CN-01), so paying for the chore can increase losses.
- Head-loss rounding is per assessment (`ceil`), so three marginal assessments in one
  night can remove more head than their combined rate suggests; there is no single
  cap across the three.
- The fallback head can be the whole herd (CN-06), which can turn a chick-scale loss into
  an adult-scale one.

## Evidence

`src/farmbench/engine/livestock-husbandry.ts#herdDiscipline` (452-620),
`src/farmbench/engine/livestock-tick.ts` (967-975, 1620-1650),
`src/farmbench/engine/livestock-reserves.ts#dailyMortality` (196-260),
`src/farmbench/engine/livestock-depth.ts#bodyConditionScore` (18-25),
`#nextBcsHistory` (149-162), `src/farmbench/engine/livestock-husbandry.ts#disposalCompoundCharge`.
