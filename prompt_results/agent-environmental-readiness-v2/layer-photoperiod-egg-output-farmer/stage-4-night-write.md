# Stage 4 - Night write

Does `advanceLayerProgramNight` post the egg lot once, with shell quality from feed and health?

**Verdict: Partially functional.**

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | The Night labour pass calls `advanceLayerProgramNight`; collect is a public chore. |
| Reachable | Yes | Both paths are registered. |
| Executed | Source-verified | `src/farmbench/engine/labor-system.ts:504`; `src/farmbench/engine/species-husbandry.ts:346-444`. |
| Effective | Partial | Night advances rearing/molt; the egg lot is minted at collection, not Night. |
| Observable/recoverable | Yes | Uncollected units, shell quality and molt state are published. |
| Settled/durable | Yes | Collected eggs become an inventory lot with a deterministic id. |
| Repeatable/economical | Yes | One collect per day per herd; deterministic lot id blocks duplicates. |

## Per-stage trace

- **Tool/schema:** `perform_species_chore action=collect_eggs`; `manage_poultry action=molt`; no direct Night tool.
- **Registration/availability:** species chore and poultry tools.
- **Handler:** `advanceLayerProgramNight` (`src/farmbench/engine/poultry.ts:636`); `performSpeciesChore` collect branch (`src/farmbench/engine/species-husbandry.ts:346-444`).
- **Engine mutation:** Night transitions rearing to laying/finish, recovers a molt after 45 days, and raises shell quality by 4 on recovery (`src/farmbench/engine/poultry.ts:650-683`). Collection draws accrued `productUnits`, creates `EGG-CHORE-<herdId>-<year>-<day>` with settled grade and value, and clears floor-egg state (`src/farmbench/engine/species-husbandry.ts:375-444`).
- **Scheduler/Night caller:** `advanceLayerProgramNight` runs from the shared labour Night pass (`src/farmbench/engine/labor-system.ts:504`); collect is an interactive chore.
- **Persisted state/invariants:** batch phase, molt stamps, shell quality, and herd `productUnits`; the egg lot carries origin and storage stamps.
- **Observation/alert:** molt, shell-quality and low-light alerts (`src/farmbench/engine/poultry.ts:790-814`); next-action list names collect when units are ready (`src/farmbench/engine/poultry.ts:934-941`).
- **Ledger/NAV:** collection mints the egg inventory lot; NAV counts it in `state.inventory` value. The Night pass itself posts no egg lot.
- **Source symbols:** `advanceLayerProgramNight`; `performSpeciesChore`; `eggChoreGrade`.
- **Evidence class:** source-verified.

## What works

The Night pass is the real program clock for rearing and molt recovery. Collection is once per day and idempotent by lot id, and the egg grade is settled from the batch shell quality plus housing label.

## What is broken or missing

The named Night writer does not post the egg lot; eggs remain accrued `productUnits` until the agent calls collect. Finding `ENV75-L2`. Shell quality is also not derived from feed or health: it is a batch stamp changed only by molt, so a sick or underfed flock grades the same as a healthy one. Finding `ENV75-M3`.
