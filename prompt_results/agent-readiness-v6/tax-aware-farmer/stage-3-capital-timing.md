# Stage 3 - Capital timing

Trace machinery/structure/land purchases and input orders into recorded basis, prepaid
accounting, depreciation and cash; verify basis persists once and a rejected purchase leaves no
residue.

## Evidence matrix

| Gate | Result | Evidence |
|------|--------|----------|
| Exposed | Pass | `buy_machine`, `sell_machine`, `sell_structure`, `buy_land`, `sell_land`, `order_input` (`machinery.ts`, `structures.ts`, `leases.ts`, `inputs.ts` registry entries). |
| Reachable | Pass | Cash/machinery gates in each handler. |
| Executed | Pass | `recordPurchaseBasis` called from the Night basis pass (`src/farmbench/engine/tax.ts:458-492`). |
| Effective | Pass | Basis keyed by asset id (`tax.ts:40-45`), idempotent for an unchanged basis (`:59`); equipment purchase maps both equipmentId and machineId (`:485-489`). |
| Observable | Pass | `recordedPurchaseBasisCents` surfaced through the election readout (`tax.ts:70-79`). |
| Settled | Pass | Basis lives on `programsState.funds`; survives ticks. |
| Repeatable | Pass | Idempotent (`funds[key] === costCents` returns state). |

## Trace

- Tool/schema: purchase/sale tools.
- Handler: machinery/structures/land/inputs entries.
- Engine mutation: assets + ledger; basis recorded by `recordPurchaseBasesFromLedger`.
- Scheduler/Night caller: `postTaxDepreciationNight` runs in `advanceFinancialLifecycles`
  (`src/farmbench/engine/financial-lifecycle.ts:393-395`).
- Persisted state/invariants: `programsState.funds`.
- Observation/alert: depreciation notice (`tax.ts:541-549`).
- Ledger/NAV: non-cash balanced depreciation entry capped at equipment book value
  (`tax.ts:508-522`).
- Source symbols: `recordPurchaseBasis` `src/farmbench/engine/tax.ts:51`,
  `postTaxDepreciationNight` `src/farmbench/engine/tax.ts:499`.
- Evidence class: source-verified.

## Notes

Fully functional at source level: asset identity, cost and basis persist once, and basis is derived
from ledger postings rather than caller arguments.
