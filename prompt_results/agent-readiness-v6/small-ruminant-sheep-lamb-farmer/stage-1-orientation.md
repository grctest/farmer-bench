# Stage 1 — Orientation

Stage verdict: **Partially functional**.

## Scope

`get_herd_status`, `get_species_status`, `get_welfare_report`, `manage_predation status`, `get_observation`, `get_profit_levers`; due hoof/shear/drench dates, BCS, predator risk and enabling tools.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | six named read tools registered once in their groups | source-verified |
| Reachable | reads are phase '*' and provider-visible | source-verified |
| Executed | handlers read persisted state | source-verified |
| Effective | care-due and welfare views derive from herd state | source-verified |
| Observable/recoverable | notices/deadlines with enabling tools | source-verified |
| Settled/durable | read-only, no cash effect | source-verified |
| Repeatable/economical | read-only, no side effects | source-verified |

## Complete trace

- **Public tool / action and schema:** `get_herd_status` (foundation.ts:112), `get_species_status` (species-husbandry.ts:77), `get_welfare_report` (animal-care.ts:753), `manage_predation` (predation.ts:27), `get_observation` (observe.ts:301), `get_profit_levers` (profit-levers.ts:20), all provider-visible reads.
- **Registration and availability predicate:** Registered once each in their domain groups; `availableToolsForState` hides livestock mutation names until a herd exists, reads are phase `'*'`.
- **Handler:** Handlers project current state; `speciesChoreAlerts` and `careStatus` supply due reasons.
- **Engine mutation:** No mutation; `buildObservation` projects herd care, notices, deadlines and opportunities.
- **Scheduler / Night caller:** Read-only in all phases; no Night dependence.
- **Persisted state and invariants:** Observation is rebuilt per round; `buildObservation` and `observe-views` carry per-herd care-due reasons and active events (observe-views.ts:2696).
- **Observation / alert:** No ledger write; `get_nav_breakdown` is a separate read.
- **Ledger / NAV / settlement:** Read-only, repeatable; economic lever list is advisory.

Exact source symbols: src/farmbench/tools/registry/foundation.ts#get_herd_status; src/farmbench/tools/registry/species-husbandry.ts; src/farmbench/tools/registry/animal-care.ts; src/farmbench/tools/registry/predation.ts; src/farmbench/engine/species-husbandry.ts#speciesChoreAlerts; src/farmbench/engine/care.ts#careStatus; src/farmbench/engine/observe.ts#buildObservation; src/farmbench/engine/observe-views.ts.

## Positive path

An agent with a sheep herd sees species detail kind, care-due reasons, welfare band and predation status before acting.

## Negative / guard path

Due notices name an enabling tool only where a registered tool exists; `enabling-tool-integrity.ts#validateRegisteredToolReference` validates references pushed in at registry construction.

## Findings raised in this stage

none. See `findings-and-fixes.md` for the ranked fix and proposed regression scenarios.

## Evidence caveat

Source-only audit. No dispatcher call, `bun test`, CLI run or live provider was executed; runtime behavior is **not re-probed**. Persona parameters: --seed 1 (persona parameter recorded; dispatcher run NOT executed); ruleset standard; livestock detail herd; opening scenario default/base opening state; horizon 365 days (1460 ticks).
