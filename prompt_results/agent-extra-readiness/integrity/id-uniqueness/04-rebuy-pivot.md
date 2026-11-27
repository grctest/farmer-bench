# Stage 4 — Re-buy pivot

## Question

Does re-buying after the sell pivot mint a fresh id rather than recycling `array.length + 1`?

## Evidence

- **Source-verified:** `src/farmbench/tools/registry/machinery.ts#machineIdFromSequence:294` builds `M-${nextSequenceNumber('machinery', ...)}` and `#buy_machine:864` uses it; `src/farmbench/tools/livestock/registry-livestock-sales.ts:1670` uses `createId('herd', nextSequenceNumber('herd', state.livestock))`. `nextSequenceNumber` scans existing ids for the highest sequence (`ids.ts:117-131`), so a removed id is not reused.
- **Runtime-probed:** after the sale, `buy_machine({equipmentId:'utility_tractor_75',used:true})` → `OK` with `machineId:'M-1'`; after-pivot ids were the 9 originals plus `M-1`, `lostIds:['field_cultivator_15ft']`, `newIds:['M-1']`, `duplicates:false`.
- **Source-verified gap:** the same monotonic allocator is not universal. `length + 1` remains in e.g. `tools/registry/labor.ts:594` (`W-${existing.length + 1}`), `tools/registry/machinery.ts:2958` (`WO-${workOrders.length + 1}-C`), `engine/scheduler/index.ts:766,870`, `engine/ledger.ts:191` (`POST-${postings.length + 1}`), and `engine/agronomy.ts:811`.

## Verdict

**Probed paths work; the general promise is only partly wired.** Finding F1 in [findings-and-fixes.md](findings-and-fixes.md).
