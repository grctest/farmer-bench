# Stage 8 — Winter lay-up and cold start

**Status: pass (lay-up/off-season/cold exposure are live) with a recovery note.**
Evidence class: `source-verified`.

## Lay-up

- Provider-visible `lay_up_machine` (`src/farmbench/tools/registry/machinery-logistics.ts:1529`,
  `domain: 'machinery'`, `phase: 'M/A/E'`) requires an intact `machine_shed`
  with free floor at `SHED_SQ_FT_PER_IMPLEMENT` (200 sq ft) per machine; returns `NO_COVERED_STORAGE`, `SHED_FAILED`,
  `SHED_FULL`, `ALREADY_LAID_UP`, `MACHINE_BUSY`, `INSUFFICIENT_FUNDS`, and
  posts one 8,500¢ `repairs`/`cash` ledger entry on success.
- It persists `laidUp`, `layUpYearIndex`, `layUpThroughYearIndex = year+1`,
  `layUpStructureId`, `layUpDay`.
- The Night pass `applyMachineLayUp` (`src/farmbench/engine/machinery-system.ts:2599`)
  also lays up idle machines automatically in the freezing season, charging
  `MACHINE_LAY_UP_COST_CENTS` (8,500¢) once per year and emitting the
  `MACHINE_LAID_UP` notice.
- Recovery tools: `unlay_machine` (paid 8,500¢) and
  `draw_machine_from_layup` (free, clears stamps). Both exist and are
  provider-visible (`machinery-logistics.ts:1763`, `1896`).
- An explicit lay-up carries through the year boundary (`layUpThroughYearIndex`)
  and suppresses cold soak via `layUpProtectionActive`.

## Cold exposure and cold start

- `applyMachineColdExposure` (`machinery-system.ts:2722`) runs at Night in the
  freezing season for machines with a fuel tank or `winterExposureEligible` (the
  tank is stamped `winterExposureEligible: true` at acquisition).
- `machineColdExposureLossPct` (`machinery.ts:1690`) caps at 8% per night;
  `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` caps charged nights per
  machine-year; a covered lay-up takes zero.
- The tank has no fuel tank, so its risk is `sprayerWaterFreezeRisk(true)` =
  `COLD_START_UPSET_PCT` 0.25; `coldStartFailureRisk` gives the published 0.25
  for summer diesel and 0 for winter-grade diesel. The tank's condition loss
  feeds `machineWorkRateFactor` into cooling.
- A laid-up tank fails `bulkTankServiceable`, so its bound herd fails closed
  on collect (`COOLER_UNAVAILABLE`); the tank's own temperature still follows
  `nextTankTempC` with 0 capacity and winter ambient.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `lay_up_machine`, `unlay_machine`, `draw_machine_from_layup`; 3 explicit refusal codes. |
| Reachable | Pass | Needs a machine shed with free floor; the opening farm has one. |
| Executed | Pass | Handler posts and stamps; Night auto-lay-up also runs. |
| Effective | Pass | Laid-up tanks skip cold soak and are blocked from collection. |
| Observable | Pass | `get_machinery_status` publishes `laidUp`, `layUpYearIndex`, `layUpDay`; notices emitted. |
| Recoverable | Pass | Paid unlay + free draw-out + `repair_machine` after cold damage. |
| Settled | Pass | 8,500¢ posted once per lay-up; cold-exposure writes recompute resale. |

## Note

- The "failed restart" path is a *cold-exposure condition loss* with a
  `MACHINE_COLD_EXPOSURE` notice and `coldStartRiskPct` on the machine, not a
  separate `START_FAILED` event; there is no "failed start" handler to retry.
  The mitigation is laying up or repairing.
