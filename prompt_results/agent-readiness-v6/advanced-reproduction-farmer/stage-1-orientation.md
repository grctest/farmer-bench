# Stage 1 — Orientation (advanced-reproduction farmer)

**Stage verdict: Fully functional.** Breedable species, age/condition, open status, pending AI and transfers are visible through three provider-visible read tools.

## Evidence matrix

| Claim | Source symbol / file | Evidence class | Status |
|---|---|---|---|
| Advanced-reproduction status readable (`get_advanced_reproduction_status`) | `advancedReproductionToolEntries` `tools/registry/advanced-reproduction.ts:16`, handler `:88-95` | source-verified | pass |
| Breedable species gate and readiness | `breedable` `engine/advanced-reproduction.ts:116` | source-verified | pass |
| Pending AI / transfers recorded | `advancedReproductionAlerts:431`; protocol/transfer records | source-verified | pass |
| Herd/genetics context readable | `get_herd_status` (`foundation.ts:1021`), `get_genetics` (`registry-livestock-depth.ts:163`) | source-verified | pass |

## Complete trace

- **Public tools / schema:** `get_advanced_reproduction_status`, `get_herd_status`, `get_genetics`; provider schemas from `exportToolSchemas` `tools/registry.ts:807` / `toolViewFor:760`.
- **Registration / availability:** `TOOL_REGISTRY:579`, `availableToolsForState:715`, `providerVisibleTools:741`.
- **Handler → engine:** read-only handlers call `advancedReproductionAlerts:431` and buildObservation `engine/observe.ts:2702`.
- **Scheduler / Night caller:** n/a for orientation; `advanceReproductionNight:214` drives pending-AI state.
- **Persisted state / invariants:** `herd.advancedReproduction` protocols/transfers; `assertStateInvariants` `engine/state/invariants.ts:115`, `assertExpansionState`.
- **Observation / alert:** pending/overdue AI alerts published.
- **Ledger / NAV:** read-only.
- **Repeatability:** safe to repeat.

No open finding at this stage.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Fully functional by source** — no still-open finding in `findings-and-fixes.md` maps to this stage. Implementation context: New/relevant symbols: `src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty`, `src/farmbench/engine/livestock-breeding.ts#gestationLossProbability`.
Changed files: `src/farmbench/engine/livestock-breeding.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`, `src/farmbench/engine/livestock-cohorts.ts`. Historical stage analysis above is retained; no runtime probe was run.
