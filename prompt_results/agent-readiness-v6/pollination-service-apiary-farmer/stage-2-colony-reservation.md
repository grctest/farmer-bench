# Stage 2 - Colony reservation

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime: **not re-probed**.

## Evidence matrix

| Gate | Result | Evidence | Class |
|------|--------|----------|-------|
| Exposed | Pass | accept/cancel actions (`apiary.ts:21-24`) | source-verified |
| Reachable | Pass | living, unreserved colonies required (`registry-apiary-contracts.ts:400-423`) | source-verified |
| Executed | Pass | contract records colony ids and seams (`451-489`) | source-verified |
| Effective | Pass | `activePollinationContractColonyIds` reads accepted contracts in-window (`bees.ts:751-767`) | source-verified |
| Observable/recoverable | Pass | `NO_LIVING_COLONIES` with `availableHives`; `POLLINATION_WINDOW_ELAPSED` | source-verified |
| Settled/durable | Partial | cancel removes contract and seams (`registry-apiary-contracts.ts:297-308`) but leaves the deposit posted | source-verified |
| Repeatable | Partial | after cancel the same offer can be accepted again | source-verified |

## Trace

- **Tool/schema:** `manage_bees action=accept_contract` (`offerId`, `hiveCount`, optional `fieldId`, `cropId`); `action=cancel_contract` (`contractId`).
- **Registration/availability:** `apiaryToolEntries`.
- **Handler:** `manageApiaryContracts`.
- **Engine mutation:** accept reserves colonies, writes `apiarySeams` field binding (`477-489`), appends contract; cancel filters the contract and released seams (`297-308`).
- **Scheduler/Night:** reservation window is read at bloom and harvest settlement.
- **Persisted state/invariants:** contract `colonyIds` unique and living; `assertApiaryContracts` (`invariants-livestock.ts:523-600`).
- **Observation/alert:** contract list and settlement readout.
- **Ledger/NAV:** booking deposit posted on accept; not reversed on cancel (F100-03).
- **Source symbols:** `src/farmbench/engine/bees.ts#activePollinationContractColonyIds`, `src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts`.
- **Evidence class:** source-verified.

A record without a colony move is not produced: accept requires living colonies and writes their field seams. However the non-reversed deposit makes the stage **partially functional** economically.
