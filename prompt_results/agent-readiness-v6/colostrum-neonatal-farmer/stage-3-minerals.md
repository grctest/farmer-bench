# Stage 3: Minerals — colostrum-and-neonatal farmer

## Stage verdict

Fully functional (source-verified); prior CN-B closed.

## Scope

`manage_livestock action=minerals`, deficiency-recording aliases, inventory lots, quantity units, Night balancing and real correction of flags.

## Evidence matrix

| Gate | Current source | Evidence |
|---|---|---|
| Exposed | `minerals` action registered | source-verified |
| Reachable | Herd + inventory prerequisites | source-verified |
| Executed | `mineralBalancingDose`/`applyMineralTick` run at Night | source-verified |
| Effective | Deficiency flags derived from `mineralStatus`, not caller-asserted | source-verified |
| Observable | `minerals` in herd status | source-verified |
| Settled | Inventory/cash postings for purchased minerals | source-verified |
| Repeatable | Night cycles correct flags | source-verified |

## Positive path

A dosed deficiency is corrected on the next Night and the flag clears in status.

## Negative / guard path

No deficiency or no inventory keeps flags neutral and refuses unnecessary dosing.

## Exact source citations

- src/farmbench/engine/livestock-nutrition.ts#mineralStatus#mineralBalancingDose#applyMineralTick
- src/farmbench/tools/livestock/registry-livestock-followups.ts (mineral follow-ups)
- src/farmbench/tools/registry/foundation.ts#herdStatus (minerals)

## Evidence labels

**source-verified** throughout; no **runtime-probed** claim.
