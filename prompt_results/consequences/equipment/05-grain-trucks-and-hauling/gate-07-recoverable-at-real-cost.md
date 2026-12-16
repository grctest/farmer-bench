# Gate 7 - Recoverable at real cost

| Trace field | Evidence |
|---|---|
| Public tool/action | split load, wait for thaw, `repair_machine`, `refuel`, rebook destination, second truck, custom haul, dry/dispose |
| Engine | `haulLoadGate` partial loading; `repairMachine`; `bookContractor`; `dryGrainLot` |
| Recovery gain | bounded; a split preserves the lot and pays freight at the amount booked |
| Persistence | residual wear, wet clock |
| Observation | receipts |
| Buyer/disposal gate | post-repair truck quote |
| Ledger/NAV | each paid once (`haulReceiptLotId`, repair key) |
| Exact source symbol | `crop-haul.ts#applyHaulWorkOrder` |
| Evidence class | source-verified |

**Verdict: PASS.**
