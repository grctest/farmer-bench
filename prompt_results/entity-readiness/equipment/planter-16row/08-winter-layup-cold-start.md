# 08 — Winter lay-up and cold start

**Stage verdict: Fully functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Tool / symbol | Evidence | Class |
|---|---|---|---|
| Lay-up cost | `src/farmbench/engine/machinery-system.ts#MACHINE_LAY_UP_COST_CENTS = 8_500` | one repair/cash ledger line per lay-up | source-verified |
| Lay-up tool | `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry` (`lay_up_machine`) | provider-visible; codes `UNKNOWN_MACHINE`, `ALREADY_LAID_UP`, `NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`, `INSUFFICIENT_FUNDS`, `MACHINE_BUSY`, `PREVIEW_ONLY` | source-verified |
| Persisted state | `laidUp`, `layUpYearIndex`, `layUpThroughYearIndex`, `layUpDay`, `layUpStructureId` | survives the year boundary; `layUpProtectionActive` / `layUpCoverActive` read it | source-verified |
| Protection | `layUpCoverActive` | a covered, laid-up planter is protected from cold exposure | source-verified |
| Cold-start risk | `src/farmbench/engine/machinery.ts#coldStartFailureRisk` | returns `COLD_START_UPSET_PCT = 0.25` when freezing and `winterDiesel === false`; 0 with winter diesel | source-verified |
| Exposure loss | `machineColdExposureLossPct` | capped at 8% per night; `min(8, severity × (4 + risk × 16))` | source-verified |
| Nightly cap | `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` | `applyMachineColdExposure` returns early after 6 exposure nights/year | source-verified |
| Alert | `observe-alerts.ts` | `MACHINE_COLD_EXPOSURE` → `lay_up_machine` | source-verified |
| Calibration gate | `calibrate_equipment` | refuses `MACHINE_LAID_UP` and `FROZEN_GROUND`; a laid-up/frozen planter cannot be reset for free | source-verified |

## Trace

`lay_up_machine` → validates storage structure coverage → posts the 8,500 c line
→ stamps `laidUp`/year indices → the Night `applyMachineColdExposure` skips
protected machines, otherwise applies `coldStartFailureRisk` (0.25 in a freeze
with summer diesel) and an 8%-capped exposure loss, at most 6 nights/year →
`unlay_machine` clears the state → `calibrate_equipment` is required again before
the spring stand.

## Finding

- No open finding. The previously-noted "absent six-night cap" is **resolved**:
  `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` is enforced in
  `applyMachineColdExposure` (`engine/machinery-system.ts:2792`).

## Verdict rationale

Lay-up cost, persistent off-season state, cold-start risk, capped exposure loss
and the calibration block are all live in current source.
