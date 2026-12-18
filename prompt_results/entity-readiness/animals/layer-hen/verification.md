# Layer hen - verification notes

## Method

1. Read the design map first: the non-test Markdown under `lat.md/` (starting with
   `livestock.md`, `livestock-systems.md`, `nutrient-herd-detail.md`, `weather.md`,
   `marketing-channels.md`, `finance.md`, `tool-catalog.md`, `tool-plumbing.md`,
   `catalog.md`) plus root `README.md`/`CHANGELOG.md`. `lat.md/tests/**` and
   `lat.md/.cache/**` were excluded, and `plans/`/`deferred/` were not consulted for status.
2. Re-derived every claim from current source, starting at the catalog and
   `TOOL_REGISTRY` and following handler -> engine mutation -> Night/scheduler ->
   observation -> ledger/scoring -> invariants. Named helpers were checked for callers
   (`grep` over `src/farmbench`).
3. Wrote findings only after the source pass. The previous run's reports were moved to
   `prior/` unread, so they could not anchor the result.

Run parameters recorded for any evidence used: one fixed mode (`rulesetId = realism_v1`,
detail `individual`), default opening scenario, 365-day horizon, four phases per day.
No seed was executed. Source-derived arithmetic is used only to show reachability or an
impossibility, never as proof that a dispatcher path succeeds.

## What was verified directly in source

- Catalog identity and the 1,500 cap on both the buy and engine sides, with live callers.
- `buyLivestock` cash/cap/facility checks and ledger posting.
- `HERD_HOUSING_CAPS` consumption in the tick, welfare, husbandry and observation.
- Range-vs-confinement premium at sale, fox raid and health bonus, bedding staleness.
- `SPECIES_RATIONS.layer`, `evaluateRation`, `rationSwitchPenalty` wiring in `herdDiscipline`.
- `heatIntakeFactor` and thermal bands in the herd tick.
- `recordTreatment`, `withdrawalTicksRemaining`, the sale gate, egg-lot withdrawal block.
- `advanceHerdDisease` progression and clearance.
- Natural HPAI draw, `orderStandstill`, `insideControlZone`, `depopulationPlan`,
  indemnity posting.
- The 21-day incubation, hatch, placement, rearing, layer program, molt and recovery.
- The 126-day growth curve versus the 540-day calibrated baseline, and the advisory
  `survivorsAfterDays` re-export.
- Egg accrual at 0.85/head/day over four ticks, integer conversion at collect, persisted
  grades, 320-cent base, shell and housing stages, the withdrawal gate, contaminated-lot
  disposal and cold-chain downgrade.
- `cullClassForHerd`, the 400-day/condition/health thresholds, the 12-month cap, the
  150-cent spent-hen floor and the prime-price inversion.
- Manure accrual to `manureKg`, storage/field draw, nutrient profiles and setbacks.
- Mortality settlement, write-off, deadstock refusal, depopulation, disposal compounding.
- `runTick`, `buildObservation`, `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants`
  and the livestock/apiary NAV inclusion.

## What was not verified (and why)

- **Runtime behaviour of any tool** - not re-probed. The prompt allows a minimal fixed-seed
  public-dispatcher probe only with explicit operator authorization; none was given. Every
  dynamic claim is therefore a source reading, not a runtime result.
- **A full 365-day seeded run** - not executed. Economic viability is therefore not
  established; the source-derived margin in `stage-12-profit-invariants.md` is arithmetic,
  not a run.
- **The 540-day productive horizon inside one season** - source-derived impossibility: a
  bought point-of-lay flock is 126 days old at purchase, so age 666 falls on run day 541.
  The spent-hen threshold (age 400) is reachable on run day 274.
- **The full incubator-to-spent-hen chain inside one season** - source-derived
  impossibility: a chick placed on day X is laying at X+147 and spent at X+526.
- **Persistence round-trips across a year boundary** - the state fields are part of
  `FarmState` and the persistence docs describe the round trip, but no replay was run.
- **`bun test` / the full check chain / a live model provider** - prohibited.

## Horizon arithmetic

| Path | Start | Milestones | End of 365-day season |
|---|---|---|---|
| Bought pullet (age 126 at day 1) | day 1 | spent threshold age 400 -> day 274; calibrated horizon age 666 -> day 541 | cull reachable; 540-day horizon not |
| Hatchery chick (placed day X) | X | laying X+147; spent X+526 | point of lay reachable, spent hen not (unless X = 0 and the run continues past day 365) |
| Forced molt | any laying day | 45-day recovery | reachable |
| Incubation set | day X | hatch X+21 | reachable |

## Evidence-class ledger

- **source-verified** - all code-level claims in the stage documents.
- **committed-artifact** - catalog values (`animals.json`, `products/livestock.json`,
  `products/feed.json`, `events/events.json` references).
- **runtime-probed** - none.
- **historical** - none used for status (the prior reports were not read).

## Repeating this audit

Re-run against the same tree with the prompt file and compare the finding ids above. If the
source changes, re-check each finding's cited symbol first; the `prior/` folder holds the
earlier run's output for reference only, not as evidence of current status.
