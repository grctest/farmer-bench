# Stage: power surplus

Design intent: `lat.md/enterprise-economics.md#Final energy settlement guards` says standalone surplus is not metered export and must not post cash.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | status shows `standaloneSurplus.meteredKwh` (`src/farmbench/tools/registry/operations.ts:880-887`). |
| Reachable | Yes | read path. |
| Executed | Yes | `standalonePowerSurplusKwh` computed (`:884`). |
| Effective | Yes (no credit) | `creditStandalonePowerSurplus` has no caller outside its definition. |
| Observable/recoverable | Yes | `enablingTool: settle_power_export`. |
| Settled/durable | N/A | projection. |
| Repeatable/economical | Yes | pure. |

## Per-stage trace

- **Helper:** `creditStandalonePowerSurplus` credits the export meter from a validated surplus (`src/farmbench/engine/power-system.ts:566-572`), but grep finds no caller; only the authority map and a disclosure comment reference it (`src/farmbench/validity/authority-map.ts:62-64`; `src/farmbench/tools/registry/diversification.ts:548`).
- **Metered path:** `settlePowerExport` prices `state.extendedSystems.power.exportMeterKwh`, not a caller kWh (`src/farmbench/engine/power-system.ts:575-640`). Real export enters the meter from `settleEnergyContracts` (`src/farmbench/engine/diversified-enterprises.ts:906-909`).
- **Disclosure:** the status comment states the surplus is credited only through metered export (`src/farmbench/tools/registry/diversification.ts:548`).
- **Ledger/NAV:** none from the standalone projection.
- **Source symbol:** `src/farmbench/engine/power-system.ts#creditStandalonePowerSurplus`, `#settlePowerExport`.
- **Evidence class:** source-verified.

## Notes

Fully functional separation: the advisory surplus cannot be converted to cash, and the real export path reads the persisted meter. The status field name `meteredKwh` is slightly misleading because it is an unmetered projection (F-L1).
