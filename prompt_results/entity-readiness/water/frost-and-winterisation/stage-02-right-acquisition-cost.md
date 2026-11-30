# Right acquisition and cost — Frost protection, winterisation and burst pipe — current-source re-audit

**Stage bottom line: PARTIAL (WF-01, WF-06).** Entity: the irrigation hazard chain (`frostPlantingGate`, `frostProtectionOutcome`, day 280, `burstPipeOutcome`). Findings carried into this stage: WF-01, WF-06.

## Evidence matrix

| Gate | Coverage in this stage | Exact source symbols cited | Evidence class |
|---|---|---|---|
| Exposed | covered by trace fact 1 | tools/registry/water.ts:208-399, engine/water-rights.ts:209-261, expiresYearIndex = year + max(1, years), :236, :241-242 | source-verified (structure) |
| Reachable | covered by trace fact 2 | :251-255, :256-275, :344-362 | source-verified (structure) |
| Executed | covered by trace fact 3 | :378-381, :308-324, :292-305 | source-verified (structure) |
| Effective | covered by trace fact 4 | water-rights.ts:232, water.ts:334-337 | source-verified (structure) |
| Observable / recoverable | structural facts only; runtime not re-probed | water-rights.ts:232, water.ts:334-337 | source-verified (structure) |
| Settled / durable | structural facts only; runtime not re-probed | water-rights.ts:232, water.ts:334-337 | source-verified (structure) |
| Repeatable / economical | structural facts only; runtime not re-probed | water-rights.ts:232, water.ts:334-337 | source-verified (structure) |

Matrix cells reference numbered facts in the complete trace below; every material claim is labelled there.

## Complete trace

1. `buy_water_right` (`tools/registry/water.ts:208-399`) is a single water-domain tool (phase M/A/E); `acquireWaterRight` (`engine/water-rights.ts:209-261`) persists `WR-<fieldId>` / `WELL-<fieldId>`, `expiresYearIndex = year + max(1, years)` (`:236`) and catalog capacity at 0.65 pump efficiency (`:241-242`).
2. Price is handler-derived from catalog rows: `annual_limit_ml×2,500×years + max_flow_lpm×100×years + acres×1,000` (`:251-255`), with safe-integer and cash checks before a single ledger/cash posting (`:256-275`, `:344-362`).
3. Caller-forged economics are refused: tariff overrides are echoed in `ignoredArgs` (`:378-381`) and capacity regressions are rejected or warned (`:308-324`); a zero-deliverable-capacity source is rejected with `SOURCE_UNAVAILABLE_DROUGHT` (`:292-305`).
4. WF-01 reproduces: caller `acres` prices the purchase while the right stores `field.acres` (`water-rights.ts:232`). WF-06 reproduces: tariff is frozen at purchase (`water.ts:334-337`).

## Verdict for this stage

PARTIAL (WF-01, WF-06). Evidence: source-verified for all mechanics cited above; runtime behavior not re-probed and economic viability not established here.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Partially functional — WF-01 caller-understated acres still buys a full-field right**. Current authority/authorities: `tools/registry/water.ts#buy_water_right (caller acres understated)`, `water-rights.ts#acquireWaterRight`. No dispatcher probe, live provider, `bun test` or full suite was run.
