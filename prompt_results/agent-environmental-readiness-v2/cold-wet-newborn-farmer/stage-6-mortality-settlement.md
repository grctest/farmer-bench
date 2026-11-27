# Stage 6 — Mortality settlement

**Question:** do neonatal losses settle versus the protection actually in place?

## Source-verified mechanics

- `herdDiscipline` returns `headLost` and `healthPenalty`; the Night tick subtracts `discipline.headLost` from `headAfterFox` (`src/farmbench/engine/livestock-tick.ts:745-747`) and applies `dHealth` (`:743`) — real state loss, not a notice.
- Cold-wet loss is `min(cohort, max(1, ceil(cohort * newbornLossShare)))` (`livestock-husbandry.ts:543-548`); brooder loss is `ceil(head * mortalityRate)` (`:461`); creep loss is `min(pigletHead, pigletLossHead)` (`:469`).
- `healthPenalty` from these sources feeds `bodyConditionScore`-derived condition via the health offset path in `src/farmbench/engine/livestock-tick-helpers.ts:282-304` — so protected and unprotected cohorts diverge in condition as well as head count.
- `dailyMortality` (`livestock-reserves.ts:194-269`) independently adds a colostrum-missed term when `newbornShare > 0` and `neonatalCover < 1`; the cold-wet head loss is separate and additive.

## Gaps / broken

- `herdDiscipline.notices` is truncated to three entries (`livestock-husbandry.ts:577`), so the cold-wet/brooder/creep note can be dropped on a day with ration, parasite and fly notices — the loss lands without a published reason.
- There is no per-cohort ledger: `newbornHead` is a single seam, so an agent cannot see which protected cohort survived versus which was lost.

**Verdict:** works — real settlement and condition divergence; warning attribution is weak. **Runtime-probed: none.**
