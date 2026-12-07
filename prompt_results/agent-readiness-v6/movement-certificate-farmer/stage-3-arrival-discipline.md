# Stage 3 - Arrival discipline

After buying or introducing stock, is an early sale blocked by a state-derived arrival standstill, purchase-record requirement, certificate timing and release path, identically across outlets?

## Evidence matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | gate code `STANDSTILL_BLOCK` |
| Reachable | Pass | purchase writes a movement row |
| Executed | Pass | `arrivalStandstill` in the gate |
| Effective | Pass | derived from purchase row + six days |
| Observable/recoverable | Pass | `daysRemaining` + enabling tool |
| Settled/durable | Pass | earliest purchase row retained |
| Repeatable | Pass | clears after six days |

## Trace

- **Tool/schema:** all live outlets through `livestockSaleGate`.
- **Registration/availability:** `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` (`:405`).
- **Handler:** arrival check at `:450-464`.
- **Engine mutation:** none on rejection.
- **Scheduler/Night caller:** calendar ordinal.
- **Persisted state/invariants:** `herd.movements`, `purchaseOnFile`.
- **Observation/alert:** standstill surfaced in observation alerts.
- **Ledger/NAV:** none.
- **Source symbols:** `src/farmbench/engine/livestock-husbandry.ts#arrivalStandstill`, `#ARRIVAL_STANDSTILL_DAYS` (6); `livestock-sale-gate.ts:450`.
- **Evidence class:** source-verified.

## Assessment

Functional and identical across outlets because they all call the same gate.
