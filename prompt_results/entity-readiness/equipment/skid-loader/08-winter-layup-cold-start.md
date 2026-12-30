# Stage 8 — Winter lay-up and cold start

**Verdict for this stage: fully functional (source-verified).**

## Requirement

`lay_up_machine` posts `MACHINE_LAY_UP_COST_CENTS` (8500¢) and
`applyMachineLayUp` is invoked at Night. A cold start with summer diesel in a
freeze carries `coldStartFailureRisk` 0.25; `machineColdExposureLossPct` up to
8% per night for at most 6 exposures a year; these consume persisted state, not
just a notice.

## Evidence matrix

| Gate | Status | Evidence class | Source symbol | Note |
|---|---|---|---|---|
| Lay-up cost 8500 | pass | source-verified | `src/farmbench/engine/machinery-system.ts#MACHINE_LAY_UP_COST_CENTS` (8500) | both tool and automatic Night pass debit repairs/cash |
| `lay_up_machine` tool exposed | pass | source-verified | `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry` (order 72.8) | provider-visible; `dry_run` previews |
| Explicit refusal codes | pass | source-verified | same | `NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`, `INSUFFICIENT_FUNDS`, `MACHINE_BUSY`, `ALREADY_LAID_UP` |
| Night lay-up | pass | source-verified | `machinery-system.ts#applyMachineLayUp` called in the Night branch | automatic when freezing; also honours `layUpRequested`; requires covered shed (via `layUpCoverActive`) |
| Protection persisted | pass | source-verified | same | sets `laidUp`, `layUpYearIndex`, `layUpThroughYearIndex`, `layUpStructureId`, `layUpDay` |
| Lay-up blocks work | pass | source-verified | `machineCapabilityVerdict` (`MACHINE_LAID_UP`, `enablingTool: unlay_machine`) | `unlay_machine` / `draw_machine_from_layup` exist |
| Cold-start risk 0.25 | pass | source-verified | `src/farmbench/engine/machinery.ts#coldStartFailureRisk`, `#COLD_START_UPSET_PCT` (0.25) | `winterDiesel` false + freezing → 0.25, else 0 |
| Cold exposure up to 8% / 6 nights | pass | source-verified | `#machineColdExposureLossPct`, `#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP` (6) | severity-scaled, `Math.min(8, ...)`; annual counter `coldExposureCount` |
| Cold exposure persisted | pass | source-verified | `machinery-system.ts#applyMachineColdExposure` | subtracts condition, recomputes resale, increments exposure count; skipped when `layUpCoverActive`; clears frozen risk when thawed |
| Cold start refusal | pass | source-verified | `machineCapabilityVerdict` (`COLD_START_REFUSED`, `enablingTool: refuel`) | summer diesel in freezing season refuses activation; winter blend clears it |

## End-to-end trace

- `lay_up_machine` validates machine, not already laid up, shed exists and is
  serviceable with free floor space (needs `SHED_SQ_FT_PER_IMPLEMENT`), cash,
  and no active work; then posts one 8,500¢ ledger entry and stamps the
  lay-up seam. A sprayer additionally gets `sprayerLayUp`.
- The Night pass `applyMachineLayUp` handles automatic lay-up when
  `isFreezingSeason(clock.day)`: it needs a covered, healthy `machine_shed`
  with capacity; if none, it emits `NO_COVERED_SHED` once and skips. Busy or
  out-of-service machines are skipped.
- `applyMachineColdExposure` runs every Night; for each exposed machine
  (fuel tank present or `winterExposureEligible`), not laid up, not
  out-of-service, and within 6 exposures that year, it deducts
  `machineColdExposureLossPct(temperature, risk)` (scaled by an exposure
  decay), sets `coldStartRiskPct`, and records the day/year/count.
- `machineCapabilityVerdict` refuses activation with `COLD_START_REFUSED`
  while summer fuel remains in a freeze, and `FUEL_EMPTY` when the tank is at
  the 5 L reserve.
- **Observation**: status publishes `laidUp`, `layUpYearIndex`,
  `coldStartRiskPct`, `winterDiesel`, `freezing`, `freezingBasis`.
- **Ledger**: one 8,500¢ posting per lay-up; no double charge in the Night pass
  (`layUpProtectionActive` skips).

