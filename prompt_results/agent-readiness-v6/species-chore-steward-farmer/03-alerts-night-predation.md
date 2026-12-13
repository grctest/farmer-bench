# Stages 5-6: Alerts, Night effects and predation interplay

## Stage 5 - Alerts and Night effects

| Gate | Result | Evidence | Symbol |
| --- | --- | --- | --- |
| Exposed | Pass | source-verified | `advanceSpeciesChoresNight` is called from `runNightDomainPasses` (`src/farmbench/engine/labor-system.ts:516`), only for owner and hired-crew paths alike because the pass is farm-level |
| Reachable | Pass | source-verified | Night phase only (`clock.phase !== 'night'` returns unchanged) |
| Executed | Pass | source-verified | litter decay, brooder expiry, missed-chore notices, floor-egg aging and egg cold-chain grading all run in the pass |
| Effective | Partial | source-verified | neglected/low-litter health penalties write `healthPct`; missed notices are idempotent by notice id; but `collect_eggs` missed notices only fire at exactly `daysSince === 1` (a two-day skip is silent) - Low |
| Observable | Pass | source-verified | `speciesChoreAlerts` merged into `allAlerts` in `src/farmbench/engine/observe-views.ts:3409`; projection capped at `MAX_SPECIES_CHORE_PROJECTION = 8` |

Alert parity with `get_species_status`: both call `speciesChoreAlerts`.
`get_observation` carries the same alerts plus a bounded structured
`speciesChoreView`. The projection truncates to eight rows, so a farm with many
due chores sees only the first eight in the structured view while the alert
array keeps all of them - acceptable but worth noting.

`advanceSpeciesChoresNight` also runs on farms with no hired crew because it
sits in the shared Night domain passes, not in the payroll path.

## Stage 6 - Predation interplay

| Gate | Result | Evidence | Symbol |
| --- | --- | --- | --- |
| Exposed | Pass | source-verified | `manage_predation` (`src/farmbench/tools/registry/predation.ts`) actions register/assign_guardian/install/dispose/risk/hygiene/status |
| Reachable | Partial | source-verified | `assign_guardian` requires the protected herd to be registered and the dog to be alive, healthy and **freshly walked on its own predation seam** |
| Executed | Pass | source-verified | `advancePredationNight` called at `src/farmbench/engine/labor-system.ts:507` |
| Effective | Pass | source-verified | `predationRisk` applies `assignedGuardianReduction`; legacy `guardian_dog` controls are filtered out by design |
| Observable | Pass | source-verified | `predationAlerts` and `predationRiskView` expose risk, controls and guardian efficacy |

Chore/predation coupling:

- `walk_guardian_dogs` writes `predation.guardianWalkYearIndex/Day` only when
  `herd.predation !== undefined` (`src/farmbench/engine/species-husbandry.ts`,
  walk branch).
- `guardianWalkReduction` reads only `herd.predation` stamps and the herd's
  yard siting and water-care freshness.
- `assignGuardian` rejects with `GUARDIAN_WALK_STALE` when that reduction is 0.

`buy_livestock` does not create a predation seam for the dog
(grep of `registry-livestock-sales.ts` shows no `predation` write), so the
chore's walk is invisible to the guardian product until the agent separately
calls `manage_predation action=register herdId=<dog>`. That is SC-04.

No chore automatically registers or services predation controls: the two
domains share only the dog's persisted walk stamp and yard-siting fields. This
matches the documented intent.

Prior F1 note: the old mechanism ("walk writes a `guardian_dog` control that
`predationRisk` filters out") no longer exists in the current source. The walk
stamp is the persisted truth and `assignedGuardianReduction` consumes it. Not
re-reported as open.
