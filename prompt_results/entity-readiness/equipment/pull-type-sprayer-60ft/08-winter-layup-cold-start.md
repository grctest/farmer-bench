# 08 — Winter lay-up and cold start

## Verdict

**Mostly functional (source-verified).** Lay-up (8,500¢), the `lay_up_machine`
tool with explicit non-destructive codes, the sprayer's `sprayerLayUp` seam,
boom residual drain, cold-start risk and the 8%/night × 6-night exposure cap
are live. One Low finding: one charge protects two winters (PTS-60-09).

## Evidence matrix

| Requirement | Source | Result | Evidence |
|---|---|---|---|
| Lay-up cost 8,500¢ | `machinery-system.ts#MACHINE_LAY_UP_COST_CENTS` | 8,500 | source-verified |
| Lay-up tool exposed | `tools/registry/machinery-logistics.ts#layUpToolEntry` (`lay_up_machine`, order 72.8) | provider-visible; `NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`, `INSUFFICIENT_FUNDS`, `MACHINE_BUSY`; one ledger line | source-verified |
| Lay-up persists | stamps `laidUp`, `layUpYearIndex`, `layUpThroughYearIndex = yearIndex+1`, `layUpStructureId`, `layUpDay` | `machineLaidUpForYear` blocks work for the lay-up year | source-verified |
| Sprayer lay-up seam | `sprayerLayUp { tankDrained, chemicalSegregated, layUpYearIndex }` | stamped by both the tool and the Night pass | source-verified |
| Boom residue drained | `#drainSprayerForLayUp`; `SPRAYER_BOOM_DRAINED` notice | clears residue + emits notice when there is carried residue | source-verified |
| Night auto lay-up in freeze | `applyMachineLayUp` (`isFreezingSeason`) | charges idle machines when a shed is free; `NO_COVERED_SHED` notice otherwise | source-verified |
| Cold-start risk 0.25 | `coldStartFailureRisk(winterDiesel, freezing)` | `0` if not freezing; `winterDiesel ? 0 : 0.25` | source-verified |
| Cold-start refusal | `machineCapabilityVerdict` | only for machines with a fuel tank (`fuelTankL !== undefined`); a tankless sprayer takes the water-freeze path | source-verified |
| Sprayer water-freeze risk | `sprayerWaterFreezeRisk(freezing)` | 0.25 | source-verified |
| Exposure loss cap 8%/night | `machineColdExposureLossPct` | `min(8, severity × (4 + risk×16))` | source-verified |
| Exposure nights cap 6/yr | `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` | counted in `applyMachineColdExposure` | source-verified |
| Laid-up machine exempt | `layUpCoverActive` in the Night cold pass | skips exposure loss | source-verified |
| Recovery path | `unlay_machine` / `draw_machine_from_layup`; `MACHINE_COLD_EXPOSURE` alert points to `lay_up_machine` | active | source-verified |
| Two-winter protection | `layUpProtectionActive` (`layUpThroughYearIndex >= yearIndex`) | next winter also skipped with no charge | source-verified (PTS-60-09) |

## Trace

`lay_up_machine` → `coveredShedForLayUp` → `MACHINE_LAY_UP_COST_CENTS` ledger
post (`repairs` debit / `cash` credit) → machine stamps → if the hygiene record
has a residue product, `drainSprayerForLayUp` clears residue and adds the
`SPRAYER_BOOM_DRAINED` notice.

Night `createMachinerySystem` (Night phase): `applyMachineLayUp` →
`layUpProtectionActive` guard → `coveredShedForNightLayUp` → charge (only once
per protection window) → stamp; then `applyMachineColdExposure` computes
`risk` (`fuelTankL` ? `coldStartFailureRisk` : `sprayerWaterFreezeRisk`) →
`exposureCount < 6` → `machineColdExposureLossPct` with decay →
`withRecomputedResale` → `MACHINE_COLD_EXPOSURE` notice.

## Findings

- **PTS-60-09 (Low)** — `layUpThroughYearIndex = yearIndex + 1` and
  `layUpProtectionActive` accepts `>= yearIndex`, so the following winter is
  already protected and skipped: one 8,500¢ charge protects two winters.

## Regression scenarios

- Positive: `lay_up_machine` on a residue-bearing sprayer → OK, one 8,500¢
  ledger line, residue cleared, `SPRAYER_BOOM_DRAINED` emitted.
- Negative: an unlaid sprayer on a freezing night → condition loss, one
  `MACHINE_COLD_EXPOSURE`, `coldExposureCount: 1`, after six nights no further
  loss in that year; a laid-up sprayer takes no loss in that year.

