# Stage 1 — Orientation

Tools: `get_apiary_quality`, `get_bee_treatment_guard`, `manage_bees inspect`, `get_observation`, `get_profit_levers`.

## Evidence matrix
| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `beesToolEntries` (`tools/livestock/bees.ts:19`); guard action `get_bee_guard` (`bees.ts:25`) |
| Reachable | PASS | Read-only, apiary-state derived |
| Executed | PASS (source) | `manageBees` inspect branch (`registry-livestock-bees.ts:177`) |
| Effective | PASS | Colony strength, mite/withdrawal and split/winter readiness derived at `engine/bees.ts:336` (`deriveSplitReady`), `:347` (`deriveWinterRisk`) |
| Observable | PASS | `buildObservation` (`engine/observe.ts:2931`) projects bloom calendar (`observe-views.ts:2820`) |
| Settled/durable | PASS | Read-only |
| Repeatable/economical | N/A | Orientation only |

## Trace
- Tool/schema: inspect action on `manage_bees`; `get_bee_guard`.
- Registration/availability: `beesToolEntries`, `apiaryToolEntries` (`tools/livestock/apiary.ts:42`).
- Handler: `manageBees` (`registry-livestock-bees.ts:355`).
- Engine mutation: none (inspect).
- Scheduler/Night caller: read at observation build.
- Persisted state/invariants: `assertApiaryContracts` (`engine/state/invariants-livestock.ts:523`).
- Observation/alert: treatment guard points to `manage_bees action:harvest` / `action:treat` (`bees.ts:85-86`).
- Ledger/NAV: none.
- Evidence class: source-verified.
