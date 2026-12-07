# Stage 3 — Protection and climate

Setup: seed 42 · current ruleset · standard diversified farm · 365 days · runtime **not re-probed**.

## Evidence matrix
| Gate | Result | Evidence | Source symbol |
|---|---|---|---|
| Exposed | Pass | `build_protected_structure`, `manage_greenhouse enable/climate` registered | `src/farmbench/tools/registry/greenhouse.ts#greenhouseToolEntries` |
| Reachable | Pass | capital + work order | `src/farmbench/engine/protected-cultivation.ts#buildProtectedStructure` |
| Executed | Pass | Night advances protected/greenhouse state | `src/farmbench/engine/protected-cultivation.ts#advanceProtectedNight`, `src/farmbench/engine/greenhouse-climate.ts#advanceGreenhouseNight` |
| Effective | Partial | `protectedYieldFactor`/`frostBufferC`/`greenhouseDiseaseFactor` are generic; no flower branch or compatibility | `protected-cultivation.ts#protectedYieldFactor`, `#frostBufferC`; `greenhouse-climate.ts#greenhouseDiseaseFactor` |
| Observable/recoverable | Pass | climate readout; vent/heat/closed settings | `greenhouse-climate.ts#enableGreenhouseClimate` |
| Settled/durable | Pass | structure records are NAV-bearing; energy posts at Night |
| Repeatable/economical | Not verifiable | capital/energy unprobed | — |

## Trace
- **Tool/schema:** structure build args; climate mode `vent|heat|closed`.
- **Registration/availability:** registered for all field crops.
- **Handler:** greenhouse/protected tool handlers.
- **Engine mutation:** structure state, temperature/vent, disease factor.
- **Scheduler/Night caller:** `advanceProtectedNight`, `advanceGreenhouseNight`.
- **Persisted state/invariants:** `assertGreenhouseState` (`state/invariants-extra.ts#assertGreenhouseState`).
- **Observation/alert:** climate view.
- **Ledger/NAV:** capital and nightly energy.
- **Source symbol:** `src/farmbench/engine/greenhouse-climate.ts#advanceGreenhouseNight`.

## Stage verdict
**Partially functional.** Structures and climate run generically, but nothing is flower-specific: a premium flower climate (humidity for vase life, cool bloom) is not modeled distinctly from any other crop. Finding HI-01.
