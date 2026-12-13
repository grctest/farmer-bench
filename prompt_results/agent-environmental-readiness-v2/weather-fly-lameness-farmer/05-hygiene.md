# Stage 5 - Hygiene

Barn hygiene, penalty settlement, and whether hygiene actions mutate state.

## What works

- `checkBarnHygiene` (`predation.ts:789-824`) is a real paid mutation:
  it refuses on unknown herd or short cash, posts the ledger entry, stamps
  bedding and clean care tasks, and writes `beddingConditionPct: 95` and a
  seeded `pestCount` (0..5) to the herd's predation seam with
  `lastHygieneDay`.
- `applyPenRemediation` (`livestock-husbandry.ts:2178+`) is a second paid
  remediation that stamps `clean` care and restores bedding to
  `PEN_REMEDIATION_BEDDING_PCT` = 95 for `PEN_REMEDIATION_FEE_CENTS` = 3,500.
- Stale bedding feeds the cold-wet newborn assessment and
  `assessColdWetNewborn` notices (`livestock-husbandry.ts:565-589`), and the
  predation seam feeds predator introduction risk.

## What is broken or missing

1. **Hygiene does not feed the fly/lameness penalties.** The bedding and pest
   state written here is never read by `lamenessScoreForHerd` or
   `herdDiscipline` (stage 3), so the action the lens sells has no effect on
   the penalties the lens measures. Severity: Medium.
2. **Two paid hygiene actions overlap without one authority.** `checkBarnHygiene`
   (predation tool) and `applyPenRemediation` (husbandry task) both restore
   bedding to 95 at different prices (the hygiene round is
   `BARN_HYGIENE_COST_CENTS` plus care costs; remediation is 3,500) - an agent
   can pay both on the same day with no dedupe.
3. **`pestCount` is seeded noise, not a state the agent can inspect** in the
   herd observation; only predation risk consumes it.

## Fixes

- Feed `beddingConditionPct` and `pestCount` into the lameness score and
  discipline penalty, then let one paid round clear both.
- Give the two actions one authority (or make remediation refuse when a hygiene
  round already ran that day) and publish the cheaper valid action.
- Expose bedding condition and pest count in the herd observation with an
  enabling tool.
