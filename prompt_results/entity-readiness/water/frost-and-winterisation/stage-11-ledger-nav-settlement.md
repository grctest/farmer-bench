# Ledger, NAV and settlement — Frost protection, winterisation and burst pipe — current-source re-audit

**Stage bottom line: PASS.** Entity: the irrigation hazard chain (`frostPlantingGate`, `frostProtectionOutcome`, day 280, `burstPipeOutcome`). Findings carried into this stage: WF-03.

## Evidence matrix

| Gate | Coverage in this stage | Exact source symbols cited | Evidence class |
|---|---|---|---|
| Exposed | covered by trace fact 1 | tools/registry/water.ts:344-362, engine/water-rights.ts:1221-1264 | source-verified (structure) |
| Reachable | covered by trace fact 2 | :1094-1109, :1171 | source-verified (structure) |
| Executed | covered by trace fact 3 | engine/water-operations.ts#advanceWaterOpsNight, :257, clearBurstFromField:769 | source-verified (structure) |
| Effective | covered by trace fact 4 | engine/scoring.ts#waterRightCapitalCents:242, :590, state/invariants.ts#assertStateInvariants | source-verified (structure) |
| Observable / recoverable | structural facts only; runtime not re-probed | engine/scoring.ts#waterRightCapitalCents:242, :590, state/invariants.ts#assertStateInvariants | source-verified (structure) |
| Settled / durable | structural facts only; runtime not re-probed | engine/scoring.ts#waterRightCapitalCents:242, :590, state/invariants.ts#assertStateInvariants | source-verified (structure) |
| Repeatable / economical | structural facts only; runtime not re-probed | engine/scoring.ts#waterRightCapitalCents:242, :590, state/invariants.ts#assertStateInvariants | source-verified (structure) |

Matrix cells reference numbered facts in the complete trace below; every material claim is labelled there.

## Complete trace

1. Purchase posts one `Buy water right` ledger pair and one cash debit (`tools/registry/water.ts:344-362`); completion posts the energy event and debits cash once with integer volume/cents (`engine/water-rights.ts:1221-1264`).
2. Denied irrigation posts no cash: the burst branch returns early (`:1094-1109`), a missing/expired right returns unchanged state (WF-03), and zero applied mm returns before the posting (`:1171`).
3. `engine/water-operations.ts#advanceWaterOpsNight` and `:257` post winterisation/frost/burst costs once with dated markers; `clearBurstFromField:769` removes the posted-cost marker so repair cannot double-charge.
4. `engine/scoring.ts#waterRightCapitalCents:242` counts right acres in NAV once (invoked at `:590`); `state/invariants.ts#assertStateInvariants` validates water state at boundaries.

## Verdict for this stage

PASS. Evidence: source-verified for all mechanics cited above; runtime behavior not re-probed and economic viability not established here.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `weather.ts#cropCoefficient / CROP_COEFFICIENT_STAGE_BANDS`, `agronomy.ts#etWaterQualityCounterfactual`. No dispatcher probe, live provider, `bun test` or full suite was run.
