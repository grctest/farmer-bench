# Gate 1 — Triggerable and reachable

| Field | Value |
|---|---|
| Public tool/action | harvest work order, `configure_machine` (header/settings), `unload_grain`, `repair_machine`, `schedule_maintenance` |
| Schema | Header mount `combine` enforced by `checkMachineConfigure` (`machinery.ts:923-937`); crop-scope checked at activation (`headerCoversCrop`, `harvest.ts:483-498`). |
| Handler | `[[src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion]]`; `[[src/farmbench/engine/harvest.ts#harvestToInventory]]` |
| Engine mutation | harvest lot creation, combine loss, rock downtime, header wear |
| Scheduler/Night | `[[src/farmbench/engine/machinery-system.ts#workingHeaderMachineId]]` (239), `applyCombineLoss` (1449) |
| Observation | `COMBINE_SETTINGS_LOSS`, `IMPLEMENT_STRUCTURAL_BREAK`, `MACHINE_FIRE`, `MACHINE_SPILL` |
| Recovery | reconfigure, repair, unload, dry |
| Buyer gate | `[[src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents]]` |
| Settlement | `[[src/farmbench/engine/ledger.ts#postLedgerEntry]]` |
| Evidence class | source-verified |

Assessment: reachable. A header on a non-combine is refused; a wrong-crop header is refused at order creation unless the caller explicitly acknowledges it with `mismatchOverride`, in which case the priced mismatch branch settles (FB-EQ04-02 invalidated).
