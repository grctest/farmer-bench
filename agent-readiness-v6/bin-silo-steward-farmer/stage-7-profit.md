# Stage 7 — Profit

## Stage verdict

Not verifiable. Shrink, drying credit, dockage, queue cost, inventory removal, cash and NAV are wired across sale outlets in current source; no fixed-seed season was run and no storage-specific profitability band exists.

## Scope

Compare `sell_spot`, `schedule_delivery`/`haul_load`/`settle_elevator` and direct sale paths; verify shrink, drying credit, grade/mycotoxin/inspection dockage, queue cost, inventory removal, cash and NAV across repeated storage cycles.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `marketsToolEntries`, `logisticsToolEntries`, `marketChannelsToolEntries`. | source-verified |
| Provider schema / fallback / aliases | Buyer/lot/delivery keys; caller price rejected. | source-verified |
| Dispatcher validation | `validateToolArgs` → `invokeTool`. | source-verified |
| Handler | Spot, elevator-settlement and direct-channel invokes. | source-verified |
| Engine mutation | `src/farmbench/engine/markets.ts#sellSpotLot`; `src/farmbench/engine/elevator.ts#elevatorMoistureDisposition`, `#inspectionDefectReveal`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`. | source-verified |
| Scheduler / Night caller | Due delivery/forward settlement via Night passes. | source-verified |
| Persisted state / invariants | Receivables, cash, inventory removal, lot ids; `assertStateInvariants`. | source-verified |
| Observation | `get_storage_status` pre-sale risk view (caller-temperature caveat). | source-verified |
| Ledger / NAV / scoring | `postLedgerEntry`, `scoreFarmRun`. | source-verified |

## Positive path

Sound stored grain is graded high, shrink and fees are deducted once, inventory is removed, cash/receivables post and NAV reflects the realized sale.

## Negative / guard path

Caller-supplied prices are rejected; a heating lot is docked at settlement; repeated settlement of the same lot is guarded. No runtime comparison was executed.

## Evidence labels

Committed artifacts report seed 1 unprofitable and seeds 2–3 profitable with flags verified bidirectionally; no storage band exists (committed-artifact / historical, not runtime proof).

## Citations

`src/farmbench/engine/markets.ts#sellSpotLot`; `src/farmbench/engine/elevator.ts#elevatorMoistureDisposition`, `#inspectionDefectReveal`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#scoreFarmRun`.

## Stage findings

- **BS-08 — High (design) — not verifiable:** persona economics cannot be established without a fixed-seed run and a storage-specific band.
