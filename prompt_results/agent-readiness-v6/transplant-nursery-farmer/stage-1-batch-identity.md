# Stage 1 - Batch identity

Bounded transplant batches with unique ids, per-batch cell caps and a batch-count cap; a forged id must not mint capacity.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | pass | `raise_transplants` registered once in `cropAnimalExpansionToolEntries` at `src/farmbench/tools/registry/crop-animal-expansion.ts:848` (order 153, domain `field_work`, phase `M/A/E`). |
| Reachable | pass | `raiseTransplants` requires a nursery/greenhouse field, integer cells 1..`MAX_TRANSPLANT_CELLS`, cash >= cells*cost. Rejections are specific: `TRANSPLANT_REQUIRES_NURSERY` (with enabling tool), `INVALID_QUANTITY`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS` (`src/farmbench/engine/transplants.ts:223-289`). |
| Executed | pass | Registry handler calls `raiseTransplants` and returns the mutated state (`crop-animal-expansion.ts:860-879`). |
| Effective | pass | Batch persisted under `extendedSystems.transplants.batches` with a monotonic `sequence` (`transplants.ts:297-336`). |
| Observable | pass | Handler returns `batchId`, `costCents`, `healthPct`, `readyYearIndex`, `readyDay` (`crop-animal-expansion.ts:871-877`); batches are surfaced by `manage_greenhouse action=status` (`greenhouse.ts:254-266`). |
| Settled | pass | Ledger debit `seed` / credit `cash`, then `cashCents = accountBalanceCents(ledger,'cash')` (`transplants.ts:313-331`). |
| Repeatable | pass | Cap counts live batches plus work orders that still reserve a snapshot (`transplants.ts:263-285`). |

## Full trace

- Public tool / schema: `raise_transplants`; args read via `stringArgAny` / `numberArg` (`crop-animal-expansion.ts:854-866`). No exported JSON schema is declared for this entry (relies on runtime arg parsing).
- Registration / availability: single entry in `cropAnimalExpansionToolEntries` (`crop-animal-expansion.ts:845-882`); phase `M/A/E`, domain `field_work`.
- Handler: `invoke` at `crop-animal-expansion.ts:854`.
- Engine mutation: `raiseTransplants` (`transplants.ts:223`).
- Scheduler / Night caller: batch health is advanced nightly by `advanceTransplantNight` from `dailyLaborCycle` (`src/farmbench/engine/labor-system.ts:511`).
- Persisted state / invariants: `TransplantState { batches, sequence? }` (`transplants.ts:166-170`); `MAX_TRANSPLANT_BATCHES=12`, `MAX_TRANSPLANT_CELLS=20_000` (`transplants.ts:173-174`).
- Observation / alert: status action and `transplantAlerts` (`greenhouse.ts:268`; `observe-views.ts:4083`).
- Ledger / NAV: seed-expense ledger entry; no asset is booked to NAV (seedlings are expensed, not inventoried).
- Source symbol: `src/farmbench/engine/transplants.ts#raiseTransplants`, `#TRANSPLANT_CROPS`.
- Evidence class: source-verified.

## Notes

- Ids are generated internally (`TRANS-<year>-<seq>`) via `nextSequenceAfter`; the caller cannot supply an id, so a forged batch id cannot mint capacity (`transplants.ts:297-311`).
- The cell cap is per batch, not a total; 12 batches x 20k cells is the bound, which matches the documented "cell or batch caps".
