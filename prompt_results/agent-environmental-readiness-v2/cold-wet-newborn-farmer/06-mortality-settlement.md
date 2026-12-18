# Stage 6 - Mortality settlement

Re-audit: static source read, no runtime probe.

## What works (source-verified)

- The husbandry pass accumulates `headLost` from brooder, creep and cold-wet
  assessments (`src/farmbench/engine/livestock-husbandry.ts` lines 442-472,
  555-582).
- Head loss is subtracted from the herd before the Night settlement
  (`src/farmbench/engine/livestock-tick.ts` lines 985-987), and the resulting
  value write-down is settled: `settleHerdBookValue` prices gross losses and
  `livestockWriteOffEntries` posts one mortality write-down entry
  (`src/farmbench/engine/livestock.ts` lines 577-590, 671-681, 369-391;
  `src/farmbench/engine/livestock-value.ts#livestockWriteOffEntries`).
- `settleMortality` settles integer head loss and mortality debt from reserves,
  thermal, disease, mastitis, colostrum and hazard rates
  (`src/farmbench/engine/livestock-tick-helpers.ts` lines 387-494), and the
  colostrum leg uses the proper newborn window
  (`colostrumMortalityInputs`, `src/farmbench/engine/livestock-nutrition.ts`
  lines 406-419).
- Death counts reconcile to per-head records by risk order
  (`src/farmbench/engine/livestock-detail-tick.ts` lines 407-467;
  `livestock-tick.ts` lines 1850-1854), and `bodyConditionScore`/`bcsTrend`/
  `nextBcsHistory` track condition nightly
  (`src/farmbench/engine/livestock-depth.ts` lines 18-44 and
  `#nextBcsHistory` at line 149; `livestock-tick.ts` lines 1718-1725).

## Gaps for an agent

- **The husbandry head loss is not posted through `settleMortality`.** It is
  subtracted first, so it bypasses the mortality debt and the cause-specific
  rate bookkeeping; only the book value is settled afterwards. The previous
  report's claim that it goes "through the same settlement" is wrong.
- **Losses on a calving night are charged before the birth.** `headLost` hits
  the pre-birth herd (`livestock-tick.ts` lines 985-987), and only afterwards is
  `birthGain` added (lines 1829-1833). A newborn-protection failure can kill the
  dam or another adult, then add the calf.
- **The loss count is stale and non-decrementing** (High - N1): `newbornHead`
  lives 3 days, `colostrum.newborns` is never decremented, and the fallbacks
  can be the whole herd (`livestock-husbandry.ts` lines 139-150).
- **No cause is recorded** (Low - L1): the `HUSBANDRY_DISCIPLINE` notice carries
  only the assessment note, and `HERD_ATTRITION` has no cold/brooder/creep
  branch (`src/farmbench/engine/livestock.ts` lines 629-666).
- The disposal-compounding preview quotes a 2-day deadline
  (`DISPOSAL_COMPOUND_DEADLINE_DAYS`) while the settlement deadline is
  severity-scaled from `deadStockDeadlineHours`
  (`livestock-husbandry.ts` lines 1528, 1572-1573, 1603-1619) (Low - N11).

## Verdict

**Settlement is real, attribution is not.** Head and book value genuinely leave
the farm, but on birth nights the wrong animals are charged, and the agent gets
no cause-level reconciliation.
