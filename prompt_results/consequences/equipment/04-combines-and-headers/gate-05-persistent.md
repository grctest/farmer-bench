# Gate 5 — Persistent (combines and headers)

Wear, settings, repair debt, lot grade/contamination, wet holding/spoilage and missed-window effects survive documented boundaries.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Lay-up stamps year-scoped for combines and headers | `src/farmbench/tools/registry/machinery-logistics.ts` lay-up (`laidUp`, `layUpYearIndex`) |
| Registration/availability | Laid-up gate blocks dispatch for stamped year | `src/farmbench/tools/registry/machinery-logistics.ts` availability predicate |
| Handler | Combine-loss-applied flag prevents duplicate loss on lots | `src/farmbench/engine/harvest.ts#hasCombineLossApplied` (consumed in `createMachinerySystem`) |
| Engine mutation | Wear/hours accumulate with no silent reset | `src/farmbench/engine/machinery.ts#applyMachineWear` |
| Scheduler/Night caller | Night settlement preserves loss flags and debt across ticks | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` |
| Persisted state | Lot grade, moisture and mycotoxin risk persist in storage | `src/farmbench/engine/drying.ts#effectiveGradeForLot`, `#mycotoxinRiskIndex` |
| Observation/alert | Calibration overdue re-derives from ordinals each season | `src/farmbench/engine/calibration.ts#calibrationOverdue` |
| Recovery action | Shop jobs persist parts/bay state across ticks | `src/farmbench/engine/shop.ts#orderParts`, `#openRepairJob`, `#completeRepairJob`, `#maintenanceDue` |
| Buyer/disposal gate | Settled lot price reads persisted lot truth regardless of season | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Ledger/NAV settlement | Receivables/liabilities/NAV survive snapshots and replay | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun` |

Verdict: Holds.
Evidence class: source-verified.
