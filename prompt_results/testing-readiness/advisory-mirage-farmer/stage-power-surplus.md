# Stage: power surplus

Design intent: `lat.md/enterprise-economics.md#Final energy settlement guards` says standalone power surplus is a projection while the metered export is the settlement authority. The prompt asks that `creditStandalonePowerSurplus` posts no cash without a metered export.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `get_power_status` reports the surplus (`src/farmbench/tools/registry/operations.ts:930-939`). |
| Reachable | Yes | status tool, phase `*`. |
| Executed | No | `creditStandalonePowerSurplus` has no engine or tool caller (`src/farmbench/engine/power-system.ts:587-593`). |
| Effective | Advisory | the only references are the authority map and an advisory message (`src/farmbench/validity/authority-map.ts:61-68`; `src/farmbench/tools/registry/diversification.ts:545-551`). |
| Observable/recoverable | Partial | the status field is named `meteredKwh` but holds the projection (F-L1). |
| Settled/durable | N/A | nothing is persisted by the projection. |
| Repeatable/economical | Yes | `settlePowerExport` pays only `exportMeterKwh` under a once-key (`src/farmbench/engine/power-system.ts:634-740`). |

## Per-stage trace

- **Projection:** `standalonePowerSurplusKwh(state, generatedKwh)` caps a caller generated figure by generator + automation capacity over 24 h (`src/farmbench/engine/power-system.ts:568-585`).
- **Credit helper:** `creditStandalonePowerSurplus` would credit the export meter if called (`:587-593`), but no caller exists.
- **Meter:** `power.exportMeterKwh` is the only input to `powerExportQuoteCents` and `settlePowerExport` (`:596-740`).
- **Status:** `get_power_status` exposes `standaloneSurplus.meteredKwh` from the projection with `enablingTool: 'settle_power_export'` (`src/farmbench/tools/registry/operations.ts:930-939`).
- **Advisory disclosure:** the diversification status marks the same figure `advisory: true` with the settlement tool named (`diversification.ts:545-551`).
- **Ledger/NAV:** none from the projection.
- **Source symbol:** `src/farmbench/engine/power-system.ts#creditStandalonePowerSurplus`, `#settlePowerExport`.
- **Evidence class:** source-verified.

## Notes

Inflating the standalone surplus cannot post cash: the meter is written by generation settlement, not by the status projection. The residual risk is the misleading `meteredKwh` label (F-L1), not a hidden credit.
