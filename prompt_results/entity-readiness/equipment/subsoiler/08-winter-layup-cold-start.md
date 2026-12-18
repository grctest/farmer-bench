# Stage 8: Winter lay-up and cold start

**Stage verdict: Fully functional** — evidence class **source-verified**; no runtime probe. (The previously open six-night cap is now present; see "Resolved since prior audit".)

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `lay_up_machine` provider-visible with closed inputSchema; Night `applyMachineLayUp` |
| Reachable | PASS | `machinery` domain active; shed/condition/funds/busy gates explicit |
| Executed | PASS | `layUpToolEntry` posts one 8,500c line and stamps `laidUp`; Night pass mirrors it |
| Effective | PASS | cold-soak loss suppressed for stored units; cold-start risk stamped and recoverable |
| Observable and recoverable | PASS | `NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`, `INSUFFICIENT_FUNDS`, `MACHINE_BUSY`, `ALREADY_LAID_UP`, `PREVIEW_ONLY` |
| Settled and durable | PASS | `layUpThroughYearIndex = yearIndex + 1` persists across the year boundary |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run executed |

## Trace

`lay_up_machine` (`tools/registry/machinery-logistics.ts#layUpToolEntry`) charges `MACHINE_LAY_UP_COST_CENTS = 8,500` via a single `postLedgerEntry` (`repairs` debit / `cash` credit) and stamps `laidUp`, `layUpStructureId`, `layUpYearIndex` and `layUpThroughYearIndex = year + 1`; a `dry_run` returns `PREVIEW_ONLY` with no write. It refuses without a covered intact shed (`NO_COVERED_STORAGE` / `SHED_FAILED` / `SHED_FULL`), with insufficient funds, or while the machine has an active/reserved work order (`MACHINE_BUSY`). The Night `applyMachineLayUp` (`machinery-system.ts:2442`) mirrors this once per year and also posts 8,500c, with `MACHINE_LAID_UP` / `NO_COVERED_SHED` notices.

`coldStartFailureRisk` (`machinery.ts:1589`) returns `COLD_START_UPSET_PCT = 0.25` when summer diesel is used in a freeze and 0 with winter diesel; `refuel` with a winter-grade lot clears `coldStartRiskPct`, giving an actionable recovery. `machineColdExposureLossPct` (`machinery.ts:1615`) caps loss at 8%/night and scales with degrees below freezing; `applyMachineColdExposure` (`machinery-system.ts:2572`) decays it by `max(0.1, 1/(1+0.25n))`, increments `coldExposureCount`, and **enforces `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6`** (line 2643) so an unstored machine cannot soak past six charged nights in a year. `get_machinery_status` exposes `coldExposureApplicable`, `coldStartRiskPct`, `layUp*`, `freezing` and a lay-up `setupHint`.

A failed cold start does not silently destroy state: the risk is stamped and disclosed, winter refuel or lay-up is the named recovery, and a frozen field blocks a deep pass at Night (`frozenPaused` → `FROZEN_GROUND` notice) even if the tractor starts. `machineColdExposureComparator` is explicitly `settlementInput: false` observation only.

## Entity-specific checks

- The subsoiler has `fuel_capacity_l: null` but `winterExposureEligible: true`, so it takes water-freeze cold soak without a phantom fuel-start risk — `coldExposureApplicable` is true for it.
- Off-season state survives the year boundary via `layUpThroughYearIndex`; `machineLaidUpForYear` gates work and calibration until unlay.

## Resolved since prior audit

- COMMON-08 (lay-up silent Night no-op) — **Resolved**: provider-visible `lay_up_machine` with explicit non-destructive codes and one ledger line.
- SUB-COLD-CAP (missing six-night annual cap) — **Resolved**: `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` defined and enforced. The prompt's stale "Remaining caveat" is superseded by current source.

## Findings

- No stage-specific finding.

Back to the [pack index](../README.md).
