# Stage 4 - Arrival discipline

Do purchase movements, the six-day arrival standstill, quarantine, withdrawal and movement-certificate prerequisites apply before resale or processing?

## Evidence matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | gates reported by every live outlet through `livestockSaleGate` |
| Reachable | Pass | purchase writes a movement row that the gate reads |
| Executed | Pass | `arrivalStandstill` evaluated in the gate before withdrawal/certificate |
| Effective | Pass | standstill is state-derived from the purchase row |
| Observable/recoverable | Pass | `STANDSTILL_BLOCK` returns `daysRemaining` and an enabling tool |
| Settled/durable | Pass | earliest purchase row is retained under the cap |
| Repeatable | Pass | clears after six days |

## Trace

- **Tool/schema:** every sale/processing tool forwards to the gate (`cull_livestock`, `process_livestock`, `send_to_processing`, `manage_livestock action=auction|processor_delivery|sell`, `sell_product`).
- **Registration/availability:** `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` is the single authority.
- **Handler:** gate is called from `sellLivestock`, `liveHeadSaleGateBlock`, `send_to_processing` (`markets.ts:1419`), auction/processor depth, and animal-care cull.
- **Engine mutation:** none on rejection; gate returns the input state (evasion fine excepted and posted once).
- **Scheduler/Night caller:** the arrival clock is the calendar ordinal (`yearIndex*365+day`).
- **Persisted state/invariants:** `herd.movements`, `herd.purchaseOnFile`, `herd.quarantineUntilDay`, treatment records; `appendHerdMovement` keeps the earliest purchase row when trimming to `HERD_MOVEMENT_CAP` 256.
- **Observation/alert:** `src/farmbench/engine/observe-alerts.ts` surfaces arrival standstill; enabling tool is `manage_livestock action:standstill_status`.
- **Ledger/NAV:** no ledger write on rejection.
- **Source symbols:** `src/farmbench/engine/livestock-husbandry.ts#arrivalStandstill`, `#ARRIVAL_STANDSTILL_DAYS` (6); `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` (arrival at `:450`); `src/farmbench/engine/livestock-movements.ts#appendHerdMovement`.
- **Evidence class:** source-verified.

## Assessment

Fully functional. The gate checks clinical sickness, arrival standstill, disease quarantine, bought-in quarantine, material-vector exposure, HPAI standstill/control zone, withdrawal, deadstock and certificate in a deliberate order. Rejections are non-destructive and name recovery tools.
