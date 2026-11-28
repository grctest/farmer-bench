# Stage — Crop history and rotation memory (river_bottom_80 (River bottom 80))

`withFieldHistory` (last 4 seasons), `cropHistorySequence`, `yearsSinceHistoryCrop`, `rotationAcceptance` (0.12·gap interval, 0.04/yr consecutive capped 0.15, floor 0.7), `rotationDiversityIndex`, `plantingRotationQuality` and `ROTATION_INTERVAL_YEARS` persist and change the next crop; repeated corn is penalised, legume/alfalfa/cover returns an N/quality credit.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Verdict |
|---|---|---|---|
| History | field-history.ts#withFieldHistory, #cropHistorySequence, #yearsSinceHistoryCrop | source-verified | present |
| Rotation | #rotationAcceptance, #rotationDiversityIndex, #plantingRotationQuality | source-verified | present |

## End-to-end trace

- **Public tool/action:** `get_field_status`, `record_farm_plan`.
- **Registration/availability:** `TOOL_REGISTRY` (registry.ts:578), `providerVisibleTools` (:736), `exportToolSchemas` (:802), `availableToolsForState` (:714), `findTool` (:674); dispatcher `invokeTool` (runner/dispatcher.ts:835) validates/normalizes before dispatch.
- **Handler:** History read at planting.
- **Engine mutation:** Rotation factor in yield.
- **Scheduler/Night:** `postLedgerEntry` (ledger.ts:141), `accountBalanceCents` (:203), `assertStateInvariants` (state/invariants.ts:106), `runTick` (tick.ts:80), Night systems (finance/lending-night.ts, scheduler/index.ts), `scoreFarmRun` (scoring.ts:968), `computeNav` (:757), `computeDetailedNav` (:1484).
- **Persisted state/invariants:** `postLedgerEntry` (ledger.ts:141), `accountBalanceCents` (:203), `assertStateInvariants` (state/invariants.ts:106), `runTick` (tick.ts:80), Night systems (finance/lending-night.ts, scheduler/index.ts), `scoreFarmRun` (scoring.ts:968), `computeNav` (:757), `computeDetailedNav` (:1484).
- **Observation:** Rotation advisory disclosed.
- **Ledger/NAV:** n/a

## Related findings

- None: all applicable gates pass source-verified.

## Evidence class note

All claims here are **source-verified** against current `src/` unless explicitly marked `committed-artifact` (dated reference only) or `historical`. No dispatcher run, `bun test`, check chain or live provider was executed; no operator authorization for a probe was given, so runtime behavior is **not re-probed**. No fixed-seed 365-day run success is claimed.

Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
