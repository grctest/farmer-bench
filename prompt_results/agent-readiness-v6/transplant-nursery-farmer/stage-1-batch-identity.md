# Stage 1 - Batch identity

Goal: `TRANSPLANT_CROPS` and `raiseTransplants` create bounded batches with unique ids and cell/batch caps; a forged id cannot mint capacity.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `raise_transplants` in `cropAnimalExpansionToolEntries` (order 153) | committed-artifact |
| Reachable | pass | needs cash, cells and a supported crop; `TRANSPLANT_CROPS` gates ids | committed-artifact |
| Executed | pass | `raiseTransplants` persists a dated batch | committed-artifact |
| Effective | pass | cell count is compared with the crop's target plant population; ids come from a persisted sequence so expired ids are not reused | committed-artifact |
| Observable / recoverable | pass | readiness window and alerts | committed-artifact |
| Settled / durable | pass | batch cost posts once; record cap retained until settlement | committed-artifact |

## Trace

- Owner symbols: `src/farmbench/engine/transplants.ts#TRANSPLANT_CROPS`, `#raiseTransplants`.

## Findings

None.
