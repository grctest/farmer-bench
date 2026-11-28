# Stage 1 — Orientation

Stage verdict: **Partially functional**. Evidence: **source-verified**.

## Scope

`get_herd_status`, `get_species_status`, `get_welfare_report`, `manage_predation status`, `get_observation`, `get_profit_levers`; due hoof/shear/drench dates, BCS, predator risk and enabling tools.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | six named read tools registered once in their groups | source-verified |
| Reachable | reads are phase `'*'` and provider-visible | source-verified |
| Executed | handlers read persisted state | source-verified |
| Effective | care-due and welfare views derive from herd state | source-verified |
| Observable/recoverable | notices/deadlines with enabling tools | source-verified |
| Settled/durable | read-only, no cash effect | source-verified |
| Repeatable/economical | read-only, no side effects | source-verified |

## Complete trace

- **Public tool / action and schema:** `get_herd_status` (foundation.ts:112), `get_species_status` (species-husbandry.ts:77), `get_welfare_report` (animal-care.ts:753), `manage_predation` (predation.ts:27), `get_observation` (observe.ts:301), `get_profit_levers` (profit-levers.ts:20), all provider-visible reads.
- **Registration and availability predicate:** Registered once each; `availableToolsForState` hides livestock mutation names until a herd exists; reads are phase `'*'`.
- **Handler:** Handlers project current state; `speciesChoreAlerts` and `careStatus` supply due reasons.
- **Engine mutation:** None; `buildObservation` projects herd care, notices, deadlines and opportunities.
- **Scheduler / Night caller:** Read-only in all phases; no Night dependence.
- **Persisted state and invariants:** Observation rebuilt per round; `buildObservation` and `observe-views` carry per-herd care-due reasons and active events.
- **Observation / alert:** No ledger write; `get_nav_breakdown` is a separate read.
- **Ledger / NAV / settlement:** Read-only, repeatable; economic lever list is advisory.

Exact source symbols: src/farmbench/tools/registry/foundation.ts#get_herd_status; src/farmbench/tools/registry/species-husbandry.ts; src/farmbench/tools/registry/animal-care.ts; src/farmbench/tools/registry/predation.ts; src/farmbench/engine/species-husbandry.ts#speciesChoreAlerts; src/farmbench/engine/care.ts#careStatus; src/farmbench/engine/observe.ts#buildObservation; src/farmbench/engine/observe-views.ts.

## Positive path

An agent with a sheep herd sees species detail kind, care-due reasons, welfare band and predation status before acting.

## Negative / guard path

Due notices name an enabling tool only where a registered tool exists; `enabling-tool-integrity.ts#validateRegisteredToolReference` validates references at registry construction.

## Findings raised in this stage

None. The shearing defects are raised in stage 5; see `findings-and-fixes.md`.

## Evidence caveat

Source-only audit at commit `b22a8a34` (re-verified after `d65e9624` and `b22a8a34`). No dispatcher call, `bun test`, CLI run or live provider was executed; runtime behavior is **not re-probed**. Persona parameters: `--seed 1` (recorded, not executed); ruleset `standard`; livestock detail `herd`; default/base opening; horizon 365 days (1460 ticks).
