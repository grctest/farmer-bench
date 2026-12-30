# Stage 8 — Winter lay-up and cold start

**Stage verdict: Fully functional** (source-verified).

Lay-up is a provider-visible tool (`lay_up_machine`) with explicit non-destructive
codes, posts one 8,500¢ line, stamps the off-season state across the year
boundary, and blocks the planter from work. Cold-start risk 0.25, cold exposure
cap 8%/night and 6 nights/year are live; calibration is refused while laid up
or frozen.

## Evidence matrix

| Check | Source symbol | Evidence | Result |
|---|---|---|---|
| `lay_up_machine` provider-visible | `machinery-logistics.ts#layUpToolEntry` in `machineryToolEntries` | source-verified | Pass |
| explicit non-destructive codes | `UNKNOWN_MACHINE`, `ALREADY_LAID_UP`, `NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`, `MACHINE_BUSY`, `INSUFFICIENT_FUNDS` | source-verified | Pass |
| 8,500¢ posted once | `MACHINE_LAY_UP_COST_CENTS`; `postLedgerEntry` | source-verified | Pass |
| persists across year boundary | `laidUp`, `layUpYearIndex`, `layUpThroughYearIndex`, `layUpStructureId` | source-verified | Pass |
| laid-up machine blocked from plant | `machineLaidUpForYear` in `machineCapabilityVerdict` → `MACHINE_LAID_UP` + `unlay_machine` | source-verified | Pass |
| unlay reversal | `unlay_machine` (priced reversal) | source-verified | Pass |
| Night automatic lay-up in freezing season | `machinery-system.ts#applyMachineLayUp` (called Night, `isFreezingSeason(day)`) | source-verified | Pass |
| cold start risk 0.25 | `machinery.ts#coldStartFailureRisk`, `COLD_START_UPSET_PCT` | source-verified | Pass |
| summer diesel refuses to start in freeze | `machineCapabilityVerdict` `COLD_START_REFUSED` → `refuel` | source-verified | Pass |
| cold exposure loss capped 8%/night, 6 nights/year | `machineColdExposureLossPct`, `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP` | source-verified | Pass |
| Night cold-soak applies to tankless implement | `applyMachineColdExposure` (`winterExposureEligible`) | source-verified | Pass |
| a covered shed exists on the opening scenario | `scenario.ts` `machine_shed` 3,000 sq ft / 200 per implement | source-verified | Pass |
| calibration blocked when laid up / frozen | `calibrate_equipment` handler `MACHINE_LAID_UP`, `FROZEN_GROUND` | source-verified | Pass |
| lay-up cost charged once per year | `layUpProtectionActive`/`layUpYearIndex` guard | source-verified | Pass |

## Complete trace

- **Public tool / schema:** `lay_up_machine` (machineId/machine_id,
  structureId/structure_id, dry_run), `unlay_machine`, `draw_machine_from_layup`,
  `calibrate_equipment`, `get_machinery_status`.
- **Registration / availability:** all in `machineryToolEntries`; phase `M/A/E`
  (`get_machinery_status` `*`).
- **Handler:** `lay_up_machine` validates the machine, idempotent
  `ALREADY_LAID_UP`, covered shed selection (must be intact and have free
  space), catalog check, cash check, busy check, optional `dry_run` preview;
  then posts `repairs` debit / `cash` credit 8,500 and stamps
  `laidUp: true`, `layUpYearIndex`, `layUpThroughYearIndex`, `layUpStructureId`,
  `layUpDay`. Sprayers also stamp `sprayerLayUp`.
- **Engine mutation:** `applyMachineLayUp` at Night also lays up every idle
  machine in the freezing season, charging the same 8,500¢ when shed space
  exists; `applyMachineColdExposure` drains condition from unstored machines.
- **Scheduler / Night:** `layUpProtectionActive` shields overnight cold exposure;
  `machineLaidUpForYear` refuses binding for the year (`MACHINE_LAID_UP`,
  enabling `unlay_machine`); `repossessExpiredLeases` returns expired leases.
- **Persisted state:** `laidUp`, `layUpYearIndex`, `layUpThroughYearIndex`,
  `layUpStructureId`, `layUpDay`, `winterDiesel`, `coldStartRiskPct`,
  `lastColdExposureYearIndex`, `lastColdExposureDay`, `coldExposureCount`.
- **Observation / alert:** `get_machinery_status` `laidUp`, `layUpYearIndex`,
  `layUpDay`, `freezing`, `freezingBasis`, `coldStartRiskPct`,
  `coldExposureApplicable`. Notices `MACHINE_COLD_EXPOSURE` → `lay_up_machine`,
  `MACHINE_LAID_UP` → `unlay_machine`, `COLD_START_REFUSED` → `refuel`.
- **Ledger / NAV:** 8,500¢ `repairs` debit / `cash` credit per layout; cold
  exposure lowers condition → `resaleValueCents` → NAV.
- **Invariants:** lay-up year/structure consistent; condition bounds.

## Findings touching this stage

- F-03 (Medium) / F-04 (Medium) are calibration-at-acquisition issues that also
  affect early-season calibration, not lay-up itself.
