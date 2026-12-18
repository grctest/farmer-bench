# Stage 8: Winter lay-up and cold start

**Stage verdict: Fully functional** — all claims **source-verified** from current `src/`; no runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence (source-verified) |
|---|---|---|
| Exposed | PASS | `lay_up_machine`, `un_lay_machine`, `draw_machine_from_layup`, `refuel` registered once each |
| Reachable | PASS | covered-shed, funds, busy, catalog gates are state-derived; explicit non-destructive codes |
| Executed | PASS | tool posts the 8,500¢ line and stamps `laidUp`; Night `applyMachineLayUp`/`applyMachineColdExposure` run |
| Effective | PASS | condition loss via `withRecomputedResale`, `coldStartRiskPct`, `coldExposureCount` persist; cold-start refusal gates binding |
| Observable and recoverable | PASS | `coldExposureApplicable`, `coldStartRiskPct`, `laidUp`, `layUpYearIndex`, `NO_COVERED_STORAGE`/`SHED_FAILED`/`SHED_FULL`, `COLD_START_REFUSED` with `enablingTool: refuel` |
| Settled and durable | PASS | one 8,500¢ annual charge (tool or Night, not both), invariants post-invoke/tick |
| Repeatable and economical | NOT VERIFIED | no seeded dispatcher run was executed |

## End-to-end trace

| Step | Current source (exact symbol) | Evidence |
|---|---|---|
| Lay-up tool | `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry` (order 72.8, provider-visible): `NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`, `ALREADY_LAID_UP`, `INSUFFICIENT_FUNDS`, `PREVIEW_ONLY`; posts one `repairs` debit/`cash` credit of `MACHINE_LAY_UP_COST_CENTS 8500` and stamps `laidUp`, `layUpStructureId`, `layUpYearIndex`, `layUpThroughYearIndex` | source-verified |
| Night lay-up | `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` (called at line 677) uses `coveredShedForNightLayUp`, `layUpProtectionActive`, `layUpCoverActive`; skips already-laid machines so no second charge | source-verified |
| Cold start | `src/farmbench/engine/machinery.ts#coldStartFailureRisk(winterDiesel, freezing)` → `COLD_START_UPSET_PCT 0.25` for summer diesel in a freeze; `scheduler/machine-capability.ts#machineCapabilityVerdict` refuses with `COLD_START_REFUSED`/`enablingTool: refuel`; `refuel` settles winter grade from consumed diesel lots | source-verified |
| Cold exposure | `src/farmbench/engine/machinery.ts#machineColdExposureLossPct`: up to 8% per night, `min(8, severity×(4 + risk×16))`; `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` (line 678) applies `baseLoss × max(0.1, 1/(1+exposureCount×0.25))`, stamps `coldStartRiskPct`, `coldExposureCount`, and `withRecomputedResale` condition | source-verified |
| Annual cap | `src/farmbench/engine/machinery.ts#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6`, consumed at `machinery-system.ts` line 2643: `if (exposureCount >= cap) return machine`; count resets when `lastColdExposureYearIndex` differs — a real per-year ceiling | source-verified |

## Entity-specific checks

- The worst case described in the prior audit ("no annual exposure cap") is **not reachable in current source**: the six-night cap is enforced in the live Night pass before any condition write.
- Lay-up is not a silent no-op: explicit codes plus a single posted 8,500¢ charge; the Night pass honors the shed condition/failure gate.

## Findings

- No stage-specific finding.

## Resolved since prior audit

- COMMON-08 (lay-up as a silent Night no-op) is resolved.
- `C7-COLD-CAP` / prior `C7-03` (no annual cold-exposure cap) is resolved: `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP` is live in `applyMachineColdExposure`. The prompt's "Remaining caveat" note listing it as Medium is stale relative to current source.

Back to the [index](README.md).
