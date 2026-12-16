# Tick authority over herd composition

Covers `lat.md/simulation.md#Tick ordering` and `lat.md/livestock-systems.md#Advanced
reproduction` (committed-artifact) against source (source-verified).

## Who changes head

- `runTick` (`src/farmbench/engine/tick.ts`) runs the canonical system set in
  `CANONICAL_SYSTEM_ORDER` and asserts the set.
- `advanceHerdForTick` (`src/farmbench/engine/livestock-tick.ts`) settles production,
  mortality and disease effects; `removeHeadAndValue` performs action-level removals.
- Reproduction: `advanceHerdGestation` (Night) and `advanceReproductionNight` for timed AI
  and embryo transfer. Those interventions are paid, recorded, and gated by breedability.

## What a projection cannot do

`projectHerdStructure`, `selectMatings` and `survivorsAfterDays` return plain data with no
ledger, inventory or herd argument to mutate. There is no `HerdState` reference in their
signatures, so no extreme value can be "credited to inventory or cash".

## Invariants

`assertStateInvariants` runs at Night close and on persisted reads, so even a hypothetical
projected count written into state would be checked against the herd's own records
(individual cohorts, batches, value) rather than accepted.

## Observed outcome

Head count and receivable buckets after a tick match the persisted herd records, not the
projection. Timed interventions (sync protocol, embryo transfer) remain the only
agent-triggered reproduction changes and each carries a cost and a record.
