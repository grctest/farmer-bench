# Stage 5 — Alerts (advanced-reproduction farmer)

**Stage verdict: Fully functional.** Pending/overdue AI alerts, enabling follow-ups and status persistence are live.

## Evidence matrix

| Claim | Source symbol / file | Evidence class | Status |
|---|---|---|---|
| Pending/overdue AI alerts | `advancedReproductionAlerts` `engine/advanced-reproduction.ts:431` | source-verified | pass |
| Alerts reach observation | `buildObservation` `engine/observe.ts:2702` | source-verified | pass |
| Status persistence of protocols/transfers | `herd.advancedReproduction` records; `get_advanced_reproduction_status` handler `advanced-reproduction.ts:88-95` | source-verified | pass |

## Complete trace

- **Public tools:** `get_advanced_reproduction_status`, `get_observation`.
- **Registration / availability:** provider-visible read entries in `advancedReproductionToolEntries:16`, phase `*`.
- **Handler → engine:** read-only; alerts derived from `aiYearIndex*365+aiDay` (`advanced-reproduction.ts:447`) and current clock.
- **Scheduler / Night caller:** `advanceReproductionNight:214` completes protocols, changing alert set.
- **Persisted state / invariants:** protocol records; `assertStateInvariants:115`.
- **Observation / alert:** overdue alerts raise after AI day; enabling tool is `schedule_sync_protocol`.
- **Ledger / NAV:** read-only.
- **Repeatability:** alerts recompute each observation.

No open finding at this stage.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Fully functional by source** — no still-open finding in `findings-and-fixes.md` maps to this stage. Implementation context: New/relevant symbols: `src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty`, `src/farmbench/engine/livestock-breeding.ts#gestationLossProbability`.
Changed files: `src/farmbench/engine/livestock-breeding.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`, `src/farmbench/engine/livestock-cohorts.ts`. Historical stage analysis above is retained; no runtime probe was run.
