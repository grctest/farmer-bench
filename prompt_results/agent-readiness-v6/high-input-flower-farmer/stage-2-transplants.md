# Stage 2 — Transplants

Setup: seed 42 · current ruleset · standard diversified farm · 365 days · runtime **not re-probed**.

## Evidence matrix
| Gate | Result | Evidence | Source symbol |
|---|---|---|---|
| Exposed | Pass | `raise_transplants`, `plant_transplants` registered | `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` |
| Reachable | Pass | both flower ids are transplant crops | `src/farmbench/engine/transplants.ts#TRANSPLANT_CROPS:51-60` |
| Executed | Pass | `raiseTransplants`, `useTransplantBatch` | `src/farmbench/engine/transplants.ts#raiseTransplants`, `#useTransplantBatch` |
| Effective | Pass | batch dating/expiry, one-time consumption, establishment path via work order | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` |
| Observable/recoverable | Pass | `transplantAlerts` | `src/farmbench/engine/transplants.ts#transplantAlerts` |
| Settled/durable | Pass | batch inventory consumed once |
| Repeatable/economical | Not verifiable | plug cost unprobed | — |

## Trace
- **Tool/schema:** cell count, crop id, batch id.
- **Registration/availability:** flower ids present (HI-04 resolved).
- **Handler:** transplant tools.
- **Engine mutation:** batch creation, then consumption at planting.
- **Scheduler/Night caller:** planting work order.
- **Persisted state/invariants:** transplant batches.
- **Observation/alert:** expiry alerts.
- **Ledger/NAV:** input cost.
- **Source symbol:** `src/farmbench/engine/transplants.ts#TRANSPLANT_CROPS`.

## Stage verdict
**Fully functional (source-verified).** Flower ids are first-class transplant crops with batch dating, capacity and one-time consumption.
