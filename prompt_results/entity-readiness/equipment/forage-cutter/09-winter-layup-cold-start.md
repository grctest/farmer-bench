# Stage 9: Winter lay-up and cold start

**Stage verdict: Fully functional.** Evidence classes: **source-verified**. No runtime probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `lay_up_machine` (order 72.8), `unlay_machine` (72.85), `draw_machine_from_layup` (72.86), `refuel` with winter grade — all provider-visible, hand-written closed schemas. |
| Reachable | PASS | Covered-shed requirement, cash and busy-machine gates are explicit refusals with codes; unlay/draw require a laid-up machine. |
| Executed | PASS | Night pass calls `applyMachineLayUp` then `applyMachineColdExposure`; cold-start gate is shared by activation and dispatch. |
| Effective | PASS | 8,500¢ posted once; lay-up stamps block binding; ≤8%/night cold loss with a 6-night annual cap; 0.25 summer-diesel freeze penalty. |
| Observable and recoverable | PASS | `NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`, `ALREADY_LAID_UP`, `INSUFFICIENT_FUNDS`, `MACHINE_BUSY`, `COLD_START_REFUSED` with enabling tools; `draw_machine_from_layup` is a free recovery. |
| Settled and durable | PASS | Balanced `repairs`/`cash` posting; condition/resale recomputed atomically; inventory shed occupancy derived from persisted machines. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run. |

## Complete trace

- **Public tool/action & schema:** `lay_up_machine` (`machinery-logistics.ts#layUpToolEntry`, line 1517) schema admits `machineId`/`machine_id`, `structureId`/`structure_id`, `daysUntilFreeze`, `fuelLitres`, `dry_run`; `unLayUpToolEntry` (line 1751) and `drawMachineFromLayupToolEntry` (line 1884) have identity + `dry_run` schemas.
- **Registration / availability:** all three spread once into `machineryToolEntries` (machinery.ts lines 2039–2041) → `TOOL_REGISTRY`; phase `M/A/E`.
- **Handler (lay-up):** rejects already-laid-up (line 1552), missing/failed/full shed (`NO_COVERED_STORAGE`/`SHED_FAILED`/`SHED_FULL`, lines 1567–1597), unknown implement (line 1598), insufficient cash (line 1611), busy machine (line 1621); posts one `repairs`/`cash` 8,500¢ pair (lines 1642–1658), stamps `laidUp`, `layUpStructureId`, `layUpYearIndex`, `layUpThroughYearIndex` (lines 1660–1680) and recomputes cash from the ledger.
- **Night caller:** `createMachinerySystem` calls `applyMachineLayUp` (machinery-system.ts line 677, function at line 2442) and `applyMachineColdExposure` (line 678, function at line 2572) only at Night. `applyMachineLayUp` posts the same 8,500¢ charge when it acts and emits `MACHINE_LAY_UP_NOTICE`; the public tool sets `layUpRequested: false` so the Night pass does not double-charge.
- **Engine math (source-verified):** `machineColdExposureLossPct` (`machinery.ts` line 1615) = `min(8, severity × (4 + risk × 16))` with severity clamped 0..1 from `(2 − temperatureC)/10`; `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` (line 1609) with the early-return at `machinery-system.ts` line 2643; per-night decay `max(0.1, 1/(1+0.25×exposureCount))` (line 2647). `coldStartFailureRisk` (machinery.ts line 1589) = `COLD_START_UPSET_PCT = 0.25` when freezing with summer diesel, 0 with winter diesel. `machineCapabilityVerdict` refuses `COLD_START_REFUSED` on a live fuel tank without `winterDiesel` (machine-capability.ts lines 270–289) with enabling tool `refuel`.
- **Persisted state / invariants:** `laidUp`, `layUpYearIndex`, `layUpThroughYearIndex`, `layUpStructureId`, `coldExposureCount`, `coldStartRiskPct`, `winterDiesel`; `layUpCoverActive` requires the referenced shed to still stand; post-invoke invariants.
- **Observation / alert:** `MACHINE_COLD_EXPOSURE`, `MACHINE_LAID_UP`, `MACHINE_UNLAID_UP`, `COLD_START_REFUSED`, `FUEL_GRADE_MISMATCH`; `machineColdExposureComparator` is disclosure-only (`settlementInput: false`).
- **Ledger / NAV:** one 8,500¢ posting per lay-up; `withRecomputedResale` keeps condition and resale aligned; unlay charges the same published price, draw-out is free and condition-neutral.

## Entity-specific checks

- 8,500¢ charged and stored state changed; a laid-up cutter cannot be hitched: `MACHINE_LAID_UP` with enabling tool `unlay_machine` in `machineCapabilityVerdict`.
- Cold exposure capped at 8% per night, decaying, and now bounded to 6 charged nights per machine-year (FG-COLD-CAP resolved).
- 0.25 summer-diesel-in-freeze penalty is live; refuel with `grade: winter` clears `coldStartRiskPct` and stamps `winterDiesel` (machinery-logistics.ts lines 954–958), a non-destructive cold-start retry.
- Unlay and draw-out are real, machine-scoped, non-destructive transitions with explicit codes.

## Findings

None at this stage. Back to the [pack index](README.md).
