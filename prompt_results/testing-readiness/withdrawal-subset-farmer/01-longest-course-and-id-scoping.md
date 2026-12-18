# Surface 1 - longest course wins and id scoping

Design: `lat.md/livestock-systems.md#Disease and health` - `withdrawalTicksRemaining`
gates sale on the longest outstanding course; `checkLivestockSaleAllowed` blocks on the
longest outstanding course unless an `animalIds` subset scopes it to treated
individuals.

## Authorities

- `src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining` (line 176):
  `max(0, startedTick + withdrawalTicks - currentTick)`.
- `#checkLivestockSaleAllowed` (line 205): iterates matching treatment records, skips
  completed courses, keeps the maximum remaining and its blocking id. A record with
  `animalIds` is skipped only when the requested subset has no intersection.
- `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd` (line 1730): validates the
  requested ids (empty, duplicate, unknown, dead or inactive ids refuse), then applies
  the same longest-course rule with individual-animal withdrawal stamps.
- `src/farmbench/engine/food-safety.ts#matchingWithdrawalActive` (line 97): for lots it
  uses `herdWithdrawalActive` (line 59) - whole herd, no id scoping - so a lot gate
  cannot be narrowed by a subset.
- `src/farmbench/engine/food-safety.ts#lotWithdrawalClock` (line 122) names the worst
  blocking treatment for the readout.

## Runtime probe (seed 1)

| scenario | result |
| --- | --- |
| group course 100 ticks + scoped course 40 ticks | 100 ticks, blocking `TRT-GROUP` |
| group course + unrelated subset `['not-treated']` | still blocked, 100 ticks |
| scoped course only, treated id requested | blocked, 40 ticks |
| scoped course only, other id requested | allowed |
| `matchingWithdrawalActive` for the treated herd | true |
| same herd, product of another species | false |

## Verdict

The longest course wins and a herd-wide record is never narrowed. Per-animal scoping
only ever excludes animals that are not part of the requested removal; the sale path
removes exactly the listed ids, so the scoping does not hide a treated animal from the
gate that prices it.
