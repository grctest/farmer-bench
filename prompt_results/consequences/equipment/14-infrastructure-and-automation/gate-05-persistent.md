# Gate 5 — Persistent

**Required proof**: condition, failure/overdue stamps, blockage, escape liability, drift, outage debt and damaged output survive documented boundaries.

**Verdict**: Functional for the implemented fields (source-verified); no rollover reset was found. The escape liability seam does not exist (F1) and therefore cannot persist.

## Persisted fields and their lifetime

| State | Where persisted | Cleared by | Survives rollover? |
|---|---|---|---|
| `InfrastructureAssetState.conditionPct`, `failed`, `failedYearIndex/Day` | `extendedSystems.infrastructure.assets` | `repairInfrastructureAsset` / `clearLinkedStorageFailure` / `applyInfrastructureConstruction` | Yes; no year reset |
| `lastInspectedYearIndex/Day`, `registeredYearIndex`, `dueDay` | same | new inspection overwrites; due day fixed per kind | Yes; year-aware overdue in `infrastructureOverdueDays` |
| `lastDueNoticeYearIndex`, `lastFailureNoticeYearIndex` | same | repair clears; year change re-enables notice | Yes (notice may re-fire next year) |
| `field.drainage.outletBlocked`, `outletControl`, `outletSetDay`, `assetServiceFactor` | `FarmState.fields[].drainage` | `manage_water_ops` unblock/free; `applyInfrastructureServiceDerates` | Yes; no reset |
| `extendedSystems.infrastructure.runoffStamps` | infrastructure seam | FIFO cap 60 only; no clear action (F3) | Yes |
| `SensorState.drift`, `accuracy`, `lastDriftYearIndex/Day`, expiry | `state.sensors` (mirrored from info.sensors) | `recalibrateSensor` (drift ×0.25), reinstall | Yes; drift persists |
| `PowerState.gridUp`, `outageDaysRemaining`, `generatorFuelL`, `outageFuelUsedL`, `lastOutage` | `extendedSystems.power` | `advancePowerNight` decrement, `refuel_generator`, generator sale sell_automation | Yes |
| `AutomationAssetState.conditionPct`, `lastMaintenanceYearIndex` | `extendedSystems.automationAssets.assets` | `serviceAutomationAsset`; annual charge stamps | Yes |
| `EnergySite.lastSettledYearIndex`, `lastSettledKwhGenerated` | `extendedSystems.diversified.energySites` | new settlement year | Yes |
| `DigesterState.lastSettledYearIndex` | `extendedSystems.diversified.digesters` | tool settlement only | Yes |
| `FieldState.energyUse` | fields | `retireDiversifiedEnterprise` | Yes |
| Dead-stock / predation events and hygiene stamps | `herd.predation` | disposal / hygiene actions | Yes |

## Documented boundaries

- **Year boundary (365 → 366)**: no code resets condition or failed stamps. `infrastructureOverdueDays` uses `(yearIndex - origin) * 365 + day - dueDay`, so overdue continues; `lastDueNoticeYearIndex` does not equal the new year, so a due notice can re-emit. Energy settlement re-arms by `lastSettledYearIndex !== clock.yearIndex`.
- **Day/phase boundaries**: Night-only failure rolls (`advanceInfrastructureNight` is called from `runNightAutomations`, only in the Night phase of the scheduler); `advanceSensorDriftNight` requires `clock.phase === 'night'`.
- **Replay** (`seed` re-run with a `callId`): dispatcher idempotency uses content hash; ledger once keys protect repair/maintenance/energy/power export. `repairInfrastructureAsset` returns early when condition 100 and not failed.
- **Restore / harness replay**: all fields are plain `FarmState`; `assertInfrastructureState` validates on invariant sweep and re-checks paired dates.

## Persistent-attempt bypasses tested in source

- `repair_infrastructure_asset` cannot "reset" to 100 without paying (except `applyInfrastructureConstruction`'s +10 bounded once/year, F9).
- `sell_automation` removes the asset, so no stale automation state remains except the power rebuild logic explicitly preserves other generators.
- `dispose_infrastructure_asset` removes the asset but does **not** recompute field service derates (F4) — a persistent stale field value, not a reset.
- No caller path can clear `runoffStamps` (F3) or the `energyUse` flag except retirement.
- No `fence`/`gate` failure → escape liability state exists to persist (F1).

## Evidence

Source-verified. No runtime probe; a 730-day probe was not run (prompt says runtime is not re-probed by default).
