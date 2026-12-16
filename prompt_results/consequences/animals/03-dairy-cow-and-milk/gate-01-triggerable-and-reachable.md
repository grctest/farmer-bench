# Gate 1 - Triggerable and reachable

Prompt `03-dairy-cow-and-milk` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Tool/schema**: `buy_livestock` (`dairy_cow`), `manage_livestock` (milk/feed/water/sell/treat),
  `manage_dairy` (status, cool, treat_mastitis, clean_spill, repair_fire), `perform_species_chore`,
  `schedule_health_programme`/`run_herd_diagnostic`, `sellLivestockProduct`, `withProcessorSlotBooking`.
- **Availability**: herd-gated (`src/farmbench/tools/registry.ts#availableToolsForState`); no
  dairy herd at opening.
- **Handler**: `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock`;
  `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`.
- **Engine**: `src/farmbench/engine/dairy-operations.ts#dailyMilkKg`, `#dairyTankTick`,
  `#milkOutletBlock`; `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`.
- **Night**: dairy tank and lactation blocks run inside `advanceHerdForTick` on Night.
- **Persisted**: lactationDay, scc, mastitis, missedMilkings, tankTempC, cooler state, milk lots,
  treatments, hold stamps.
- **Observation**: `bulkTankObservation`, `tankDumpNotice`, `milkHoldStatus`, `careStatus`.
- **Recovery**: milking cadence, udder treatment, diagnostics, cooler service, tank cleaning,
  dumping, dry-off, cull/replace.
- **Buyer gate**: `milkOutletBlock` + `livestockSaleGate`.
- **Ledger/NAV**: milk sale, vet fees, replacement purchase, `computeNav`.

Result: **PASS**.
