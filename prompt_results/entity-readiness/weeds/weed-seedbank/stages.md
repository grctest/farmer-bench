# Stage index — weed seedbank

> Post-implementation note: all findings WD-01..WD-08 are now implemented and verified; see "Implementation status" in [findings-and-fixes.md](findings-and-fixes.md) and the updated verdict in [README.md](README.md). The stage evidence below is the original audit record.

Overall verdict: **Partially functional**. Runtime not re-probed (no fixed-seed public-dispatcher run was authorized); all non-historical claims below are **source-verified** unless marked otherwise.

| # | Stage | Gate verdict | Key evidence | Open findings |
| --- | --- | --- | --- | --- |
| 1 | [Identity and state](stage-01-identity-and-state.md) | **Pass** | `field.weedSeedbank` bounded 0..1, derived stage from `weedStageFromSeedbank`, surfaced by `get_field_status` / `weedRiskView` | — |
| 2 | [Dynamics and live callers](stage-02-dynamics-and-live-callers.md) | **Partial** | `advanceWeedSeedbank` live at `agronomy.ts:1513`; bounded 0..1 and persisted; cover/chemical escape defects | WD-02, WD-03 |
| 3 | [Advisory separation](stage-03-advisory-separation.md) | **Pass** | `projectWeedSeedbank` called only from status/advisory readers; settlement explicitly excludes projections | WD-06 (advisory consistency) |
| 4 | [Control decision and economics](stage-04-control-decision-and-economics.md) | **Partial** | `weedToolDecision`/`WEED_TOOL_ECONOMICS` wired; mechanical path reduces seedbank and charges once; zoned chemical path does not | WD-01, WD-07, WD-08 |
| 5 | [Cross-season persistence](stage-05-cross-season-persistence.md) | **Partial** | seedbank/carryover survive tick and year; chemical resistance reconstructs across years; chemical seedbank effect absent on zoned fields | WD-01, WD-04 |
| 6 | [Observation and alerts](stage-06-observation-and-alerts.md) | **Partial** | scouting and `buildObservation` disclose state, thresholds and next enabling tool; advisory assumption mismatch | WD-06, WD-05 |
| 7 | [Failure modes and recovery](stage-07-failure-modes-and-recovery.md) | **Partial** | gates are specific, non-destructive and most carry `enablingTool`; two omit it | WD-05 |
| 8 | [Profit, invariants and repeatability](stage-08-profit-invariants-and-repeatability.md) | **Partial** | invariants hold, yield penalty applies, ledger posts once; fixed-seed 365-day run not performed | WD-01, WD-04, WD-08 |

## Gate legend

- **Pass** — all applicable gates satisfied by source evidence.
- **Partial** — the mechanism exists and is wired but at least one applicable gate fails or a material defect is source-verified.
- **Fail** — the capability is dead or unconnected.
- **Not verifiable** — evidence insufficient (e.g. runtime-only claim).
