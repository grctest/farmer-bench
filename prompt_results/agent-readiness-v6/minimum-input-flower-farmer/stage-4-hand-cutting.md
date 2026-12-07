# Stage 4 — Hand cutting (owner hours and per-cut cost)

Setup: seed 42 · current ruleset · standard diversified farm · 365 days · runtime **not re-probed**.

## Evidence matrix
| Gate | Result | Evidence | Source symbol |
|---|---|---|---|
| Exposed | Pass | `harvest_field` registered | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Reachable | Partial | needs serviceable cooler for settlement | `src/farmbench/engine/crop-completion.ts:1445-1477` |
| Executed | Pass | completion routes to flower settlement | `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` |
| Effective | Pass | per-cut labour via `postFlowerCutLabour`, unique `FL-` lots | `src/farmbench/engine/labor.ts#postFlowerCutLabour:233` |
| Observable/recoverable | Partial | labour shortfall silently charged instead of surfaced | `src/farmbench/engine/crop-completion.ts:1605-1626` |
| Settled/durable | Pass | one lot per cut, stand reset | `src/farmbench/engine/crop-completion.ts:1572-1588` |
| Repeatable/economical | Not verifiable | hourly bands unprobed | `src/farmbench/engine/labor.ts` |

## Trace
- **Tool/schema:** `harvest_field`.
- **Registration/availability:** single entry.
- **Handler:** harvest completion → `applyFlowerHarvestCompletion`.
- **Engine mutation:** cut hours from `flowerCutHoursForAcres` (`labor.ts:20-21`), worker day update, stand reset.
- **Scheduler/Night caller:** `runScheduler`; `dailyLaborCycle`.
- **Persisted state/invariants:** worker hours, cut posting key, lot.
- **Observation/alert:** `COOLING_REQUIRED`; no alert for the labour fallback.
- **Ledger/NAV:** labour/cash line (FF-style MI-06).
- **Source symbol:** `src/farmbench/engine/labor.ts#postFlowerCutLabour`.

## Stage verdict
**Partially functional.** Hand-cut capacity and per-cut posting exist, but the no-worker/PPE/shift-cap case still charges cash (MI-06) and the cut requires a cooler (MI-02).
