# Stage 3 — Pivot A: add an enterprise

Stage verdict: **Fully functional by source**. Evidence: **source-verified** (F15-01 fixed and re-verified).

## Scope

`manage_bees action=establish`, `manage_poultry` with a registered action, `buy_livestock`; new state activates the correct domain and the next tick simulates it.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | enterprise tools registered once with real actions. | source-verified |
| Reachable | Domain and cash/field prerequisites; no enterprise tool is un-gated. | source-verified |
| Executed | Handlers mutate live state (`apiary`, `livestock`, `poultry`). | source-verified |
| Effective | `activeDomains` gains new domains; canonical system set static. | source-verified |
| Observable/recoverable | `get_observation` shows new domain; enabling tools named. | source-verified |
| Settled/durable | Purchase/posting debits cash once; invariants hold. | source-verified |
| Repeatable/economical | `advanceSpeciesChoresNight` at `labor-system.ts:701` covers new livestock/poultry chores (F15-01). | source-verified |

## Complete trace

- **Public tool / action and schema:** `manage_bees action=establish`, `manage_poultry` action, `buy_livestock`.
- **Registration and availability predicate:** Enterprise-specific domain/cash gates.
- **Handler:** Handlers write live enterprise state.
- **Engine mutation:** New domain present; `createStandardSystems` + `createSession` keep system set static.
- **Scheduler / Night caller:** Canonical `runTick` advances new domain in its slot; species-chore Night pass wired (F15-01).
- **Persisted state and invariants:** `assertStateInvariants`, `assertLivestock` hold after pivot.
- **Observation / alert:** New domain observable; opportunities rotate into slice.
- **Ledger / NAV / settlement:** Purchase cash posts once; assets enter NAV.

Exact source symbols: src/farmbench/engine/active-domains.ts#activeDomains; src/farmbench/engine/systems.ts#createStandardSystems; src/farmbench/runner/dispatcher.ts#createSession; src/farmbench/engine/labor-system.ts#runNightDomainPasses:701.

## Positive path

Establish bees mid-season; assert `activeDomains` gains `apiary`, canonical tick set unchanged and next tick simulates pollination.

## Negative / guard path

Attempt a gated enterprise without cash/prerequisites; assert specific rejection with unchanged domains.

## Findings raised in this stage

None (F15-01 fixed and re-verified). See `findings-and-fixes.md`.

## Evidence caveat

Source-only audit at commit `b22a8a34` (re-verified after `d65e9624`). No dispatcher, `bun test`, CLI or live provider run; runtime **not re-probed**. Persona: `--seed 1` (recorded, not executed); `standard` ruleset; `herd` detail; default opening; 365 days (1460 ticks).
