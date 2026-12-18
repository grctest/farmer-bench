# Stage 9: Winter lay-up and cold start

**Stage verdict: Fully functional.** Evidence class: **source-verified**. Persona seed `mulcher-audit-seed-1`; no dispatcher probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `lay_up_machine` provider-visible with explicit non-destructive codes |
| Reachable | PASS | shed/storage and cash gates with enabling tools |
| Executed | PASS | tool posts 8,500¢ once; Night applies lay-up/cold-exposure |
| Effective | PASS | stored condition protected; exposed condition decays with annual cap |
| Observable and recoverable | PASS | MACHINE_COLD_EXPOSURE / MACHINE_LAID_UP notices; return-to-service action |
| Settled and durable | PASS | one ledger line; lay-up stamps persist across year boundary |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run |

## Complete trace

- **Tool:** `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` (line 1520) machineId/structureId/dry_run schema; returns `UNKNOWN_MACHINE`, `ALREADY_LAID_UP`, `NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`, `UNKNOWN_IMPLEMENT`, `INSUFFICIENT_FUNDS` (enabling `borrow_operating_line`), `MACHINE_BUSY`, `PREVIEW_ONLY`; posts one `repairs` debit / `cash` credit of `MACHINE_LAY_UP_COST_CENTS=8500` via `postLedgerEntry` (lines 1642–1658), stamps `laidUp`, `layUpStructureId`, `layUpYearIndex`, `layUpThroughYearIndex = year+1`. A `return_machine_to_service`/un-lay-up action exists (lines 1789–1871) and re-posts 8,500¢.
- **Night:** `machinery-system.ts#applyMachineLayUp` (called line 677) charges 8,500¢ once per machine-year and requires a covered, intact shed with free floor space; `layUpProtectionActive`/`layUpCoverActive` protect stored machines; a laid-up machine cannot be hitched (`resolveFleetBinding`, `machineCapabilityVerdict` refuse laid-up units) until returned to service.
- **Cold start:** `src/farmbench/engine/machinery.ts#coldStartFailureRisk` returns `COLD_START_UPSET_PCT=0.25` for summer diesel in a freeze, 0 for winter diesel; `machineColdExposureLossPct` caps at 8% per night scaling with degrees below freezing and risk (lines 1615–1632).
- **Annual cap (resolved since prior audit):** `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP=6` (line 1609) is enforced by `applyMachineColdExposure` (`if (exposureCount >= cap) return machine`, line 2643); `coldExposureCount` resets when `lastColdExposureYearIndex` differs; per-night loss decays `1/(1+0.25n)`; condition written through `withRecomputedResale`. Exposed machines emit `MACHINE_COLD_EXPOSURE` notices with the lay-up hint.
- **Advisory comparator:** `machineColdExposureComparator` publishes exposed-vs-laid-up loss as `settlementInput:false` (observability only).
- **Evidence class:** source-verified.

## Entity-specific checks

- `applyMachineLayUp` charges 8,500¢ and changes stored state so the mulcher cannot be hitched without an activation path.
- Cold exposure capped at 8%/night with a 6-night/year ceiling; cold-start 0.25 summer-diesel penalty live in the Night risk roll.
- Un-lay-up and cold-start retry are real non-destructive transitions, not notices.

## Resolved since prior audit

- Prior `MU-COLD-CAP` ("no annual cap on cold-exposure condition loss") is resolved: the 6-night annual cap now exists and is enforced at line 2643.
- `COMMON-08` (silent lay-up no-op) remains resolved via the explicit-code `lay_up_machine` tool.

## Findings

- No stage-specific finding.

Back to the [pack index](README.md).
