# Verification - stale-observation farmer

## Environment and mode

- Workspace: `/workspace/farmer-bench` only.
- Batch rules: `prompt_results/_rerun/RULES.md` - source-only audit, no
  permission requests, no full test suite or check chain, no dispatcher probes,
  no live model provider, no edits outside the target folder.
- Runtime behavior: **not re-probed**. No fixed-seed run was executed.
- Mount health: no Input/output error (EIO) encountered; no path was skipped.

## What was verified (source reads)

| claim | method | result |
|---|---|---|
| Imagery tools registered/routed | `tools/registry.ts:54,161`; `registry/imagery.ts:22-104`; inventory test | verified |
| `infoNotExpired` boundary is inclusive | `info-state.ts:323-332`; callers across sensors/advice/imagery | verified |
| `offsetInfoDays` is signed and clamped | `info-state.ts:334-344`; live caller `info-advice.ts:612` | verified |
| `validUntilDay` derives from order date + revisit | `imagery.ts:24-46,195-208`; invariant `invariants-extra.ts:1845-1893` | verified for new orders; legacy fallback (SO-03) |
| Alert timing | `imagery.ts:364-379` | fires before, at and after expiry |
| Enabling tool named | `imagery.ts:274-283,292-303,349-379` | verified (structured field) |
| Sensor noise reaches installed sensors and confidence | `info-sensors.ts:156-202,234-239`; `imagery.ts:171-194`; `info-advice.ts:546-548` | verified |
| Action settles | `imagery.ts:210-242,264-346`; `water-rights.ts:1848` | verified |
| Order cap has no eviction | `imagery.ts:52,153-156,236-239`; repo-wide writers | verified (SO-01) |

## What was not verified

- A 365-day fixed-seed season, the moment the 12-order cap is hit, and the
  actual VRI effect on irrigation were not observed (no run authorized).
- The legacy year-boundary expiry (SO-03) was reasoned from the code and the
  invariant, not from a restored legacy snapshot.

## Queries used (scoped to the workspace)

- `infoNotExpired|offsetInfoDays|addInfoDays|compareInfoDates`
- `imageryAlerts|imageryFresh|imageryExpiry|imageryDaysToExpiry|IMAGERY_EXPIRY_WARNING_DAYS`
- `MAX_IMAGERY_ORDERS|orderImagery|applyImageryPrescription`
- `sensorNoiseMultiplier|weatherSensorMultiplier|marketSensorMultiplier|activeSensors`
- `variableIrrigation|setVariableIrrigation`
