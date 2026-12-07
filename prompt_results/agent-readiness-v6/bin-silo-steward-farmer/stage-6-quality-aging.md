# Stage 6 - Quality aging

`advanceStoredCropQuality`, grain aging, mixing dockage and elevator moisture
disposition into settled grade/value.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | pass | Quality is read through storage/status and sale tools. |
| Reachable | pass | Runs each Night on stored lots. |
| Executed | pass | `advanceStoredCropQuality` is called from agronomy Night (`src/farmbench/engine/agronomy.ts:2139`). |
| Effective | pass | Grade and value age from persisted moisture/hours. |
| Observable/recoverable | pass | Grade and moisture readouts at status and sale. |
| Settled/durable | pass | One writer for root lots; market path skips root lots to avoid double shrink (`src/farmbench/engine/market-system.ts:499-507`). |
| Repeatable/economical | pass | Deterministic per tick. |

## Trace

- Public tool/action and schema: `get_storage_status`, sale tools.
- Registration/availability: read path.
- Handler: `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` (`:1218`).
- Engine mutation: lot grade, value, quantity on the Night pass.
- Scheduler/Night caller: agronomy Night (`agronomy.ts:2137-2144`).
- Persisted state/invariants: lot moisture, grade, quantity.
- Observation/alert: grain storage risk readout.
- Ledger/NAV: shrink and storage debits.
- Source symbol: `src/farmbench/engine/markets.ts#grainGradeAfterAging` (`:1099`), `src/farmbench/engine/elevator.ts#settlementGradeAfterStorage` (`:1204`), `#elevatorMoistureDisposition` (`:394`), `#inspectionDefectReveal` (`:775`).
- Evidence class: source-verified.

## Notes

Root-weight lots are advanced only by agronomy Night, and the market Night pass
explicitly returns root lots unchanged to avoid a second shrink and duplicate
storage debit in the same tick (`market-system.ts:499-507`). This is a single
writer per quality path.
