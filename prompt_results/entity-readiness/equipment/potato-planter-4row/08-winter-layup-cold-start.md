# Stage 8 — Winter lay-up and cold start

**Stage verdict: Partially functional** (source-verified). The public tool path is complete and explicit; the Night pass auto-lays-up every eligible machine on a freezing night and charges 8,500¢ each with no explicit request (finding PP4-AUTO-LAYUP, Medium).

## Evidence matrix

| Material claim | Source symbol / file | Evidence class | Result |
|---|---|---|---|
| `lay_up_machine` is provider-visible with explicit non-destructive codes and one 8,500¢ ledger line | `tools/registry/machinery-logistics.ts#layUpToolEntry` (1517–1745): `NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`, `ALREADY_LAID_UP`, `UNKNOWN_IMPLEMENT`, `INSUFFICIENT_FUNDS`, `MACHINE_BUSY`, `PREVIEW_ONLY`; `MACHINE_LAY_UP_COST_CENTS = 8500` (`machinery-system.ts:2356`) | source-verified | Confirmed; COMMON-08 resolved |
| `applyMachineLayUp` charges 8,500¢ and stamps `laidUp` so the planter cannot be hitched | `engine/machinery-system.ts#applyMachineLayUp` (2442–2565); `machine-capability.ts` laid-up gate; `machineLaidUpForYear` (`machinery.ts:733–738`) | source-verified | Confirmed |
| **Night pass auto-lays-up all eligible machines on a freezing night; `automatic = true` makes the `layUpRequested` branch and `NOT_REQUESTED` notice dead** | `machinery-system.ts#applyMachineLayUp` line 2443 `const automatic = true;` then `if (automatic) { if (!isFreezingSeason(clock.day)) return state; } else { ... }` (2444–2459) | source-verified | **Confirmed defect** — see PP4-AUTO-LAYUP |
| Cold exposure capped at 8% per night, decays with additional exposures, and is now capped at 6 charged nights/machine-year | `machinery.ts#machineColdExposureLossPct` (1615–1632) `min(8, severity × (4 + risk × 16))`; `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` (1609); `machinery-system.ts#applyMachineColdExposure` (2572–2677, cap check at 2643, decay `1/(1+n×0.25)` at 2647) | source-verified | Confirmed; prior PP-COLD-CAP resolved |
| `coldStartFailureRisk` applies the 0.25 summer-diesel-in-freeze penalty | `machinery.ts#COLD_START_UPSET_PCT = 0.25` (1585), `#coldStartFailureRisk` (1589–1595) | source-verified | Confirmed; cold risk layered into `machineBreakdownProbability` (`machinery-system.ts:368–373, 423–437`) |
| Un-lay-up and cold-start retry are real non-destructive transitions | `tools/registry/machinery-logistics.ts#unLayUpToolEntry` (1751+), `#drawMachineFromLayUp` (1887+); cold risk cleared when freeze ends (`machinery-system.ts:2594–2610`) | source-verified | Confirmed; `unlay_machine` refuses an unlaid machine without a charge |

## Complete end-to-end trace

- **Public tools / actions / schemas.** `lay_up_machine` (machinery/lay_up_machine, order 72.8, `M/A/E`, closed hand-written schema accepting `machineId`/`machine_id`, `structureId`/`structure_id`, `daysUntilFreeze`, `fuelLitres`, `dry_run`), `unlay_machine` (72.85), `draw_machine_from_layup` (~72.9), `get_machinery_status` (cold exposure/season read).
- **Registration / availability.** `layUpToolEntry`, `unLayUpToolEntry`, and the draw entry are real exported `OrderedToolDefinition`s spread into the machinery group; all provider-visible.
- **Handler.** `lay_up_machine.invoke`: resolve machine → already-laid guard → covered shed lookup (`NO_COVERED_STORAGE`/`SHED_FAILED`/`SHED_FULL`) → catalog identity → cash check → busy-order check → `dry_run` preview → one ledger post → stamp `laidUp`, `layUpStructureId`, `layUpYearIndex`, `layUpThroughYearIndex`, `layUpDay`; notice `MACHINE_LAID_UP`. Night pass mirrors the same charge for automatic lay-up.
- **Engine mutation.** Machine lay-up seam stamps; `coldExposureCount`, `lastColdExposureYearIndex/Day`, `coldStartRiskPct`; `condition`/`resaleValueCents` via `withRecomputedResale` on exposure; `outOfService` for cold-start failure path (via breakdown).
- **Scheduler/Night caller.** `createMachinerySystem.run`: `applyMachineLayUp` then `applyMachineColdExposure` at `night` (676–678); `publishCalibrationReadinessAdvisories` emits advisory winterisation notices (opt-in flags, not settlement).
- **Persisted state / invariants.** `layUp*`/`cold*` seams on `MachineState`; notices once-keyed; cash reconciled to ledger after the 8,500¢ post; invariants enforce finite/bounded machine fields.
- **Observation/alert.** `MACHINE_LAID_UP`, `MACHINE_COLD_EXPOSURE`, `FUEL_RESERVE_LOW`, cold-exposure comparator notice (`machineColdExposureComparator`, advisory, `settlementInput: false`, enabling tool `lay_up_machine`).
- **Ledger/NAV settlement.** One debit `repairs` / credit `cash` of 8,500¢ per lay-up; cold exposure changes condition and recomputes resale from the stable full-condition basis.
- **Exact symbols.** `tools/registry/machinery-logistics.ts#layUpToolEntry`, `#unLayUpToolEntry`; `machinery-system.ts#applyMachineLayUp`, `#applyMachineColdExposure`, `#MACHINE_LAY_UP_COST_CENTS`; `machinery.ts#machineColdExposureLossPct`, `#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP`, `#COLD_START_UPSET_PCT`, `#coldStartFailureRisk`.

## Best/worst

- **Best:** explicit `lay_up_machine` with an intact covered shed before the freeze → one 8,500¢ charge, zero cold-exposure loss, no cold-start risk; `draw_machine_from_layup` restores service without a second charge.
- **Worst:** unstored planter on a freezing night → 0–8% condition loss per night, up to 6 charged nights/year, plus a 0.25 cold-start breakdown uplift; opening diesel is summer-grade (`scenario.ts#OPENING_DIESEL_LOT`) so the penalty is live until winterised.

## Resolved since prior audit

- **COMMON-08** — **resolved**: `lay_up_machine` is a provider-visible tool with explicit `NO_COVERED_STORAGE`/`SHED_FAILED` codes and one 8,500¢ ledger line.
- **PP-COLD-CAP (prior Medium)** — **resolved**: `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` bounds charged exposure nights per machine-year.

Back to [index](README.md).
