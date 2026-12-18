# Stages: yield monitor — summary index

Supersedes the prior audit's single-file stage table (dated evidence, not current behavior). Current statements are **source-verified**; no runtime probe was performed. Full traces and evidence matrices live in the per-stage documents linked below.

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Catalog identity and acquisition | Fully functional | [stage-1-catalog-acquisition.md](stage-1-catalog-acquisition.md) |
| 2 | Install and binding | Fully functional | [stage-2-install-binding.md](stage-2-install-binding.md) |
| 3 | Honest observation | Partially functional (YM-01) | [stage-3-honest-observation.md](stage-3-honest-observation.md) |
| 4 | Decision reach | Partially functional (YM-01, YM-02, YM-05) | [stage-4-decision-reach.md](stage-4-decision-reach.md) |
| 5 | Settlement and recurrence | Fully functional | [stage-5-settlement-recurrence.md](stage-5-settlement-recurrence.md) |

## Current anchor facts (source-verified)

- Catalog row: `src/farmbench/engine/info-sensors.ts#SENSOR_CATALOG.yield_monitor` :60-70 — kind `field_sensor`, 42,000c, 2 owner-hours, 120 acres, 3,650 days, 0.6 multiplier.
- Purchase: `src/farmbench/tools/registry/info-economy.ts#buy_sensor` :275-425 — catalog-derived price, field-bound install, duplicate and `quantity > 1` refusal, active-only `MAX_SENSORS` cap.
- Observation: scouting noise (`field-work.ts:844-859`, `info-economy.ts:679-697`) and strip-trial plot noise (`info-economy.ts:979-991`) both consume the installed multiplier; hidden yield truth is not published (`strip-trials.ts:441-528`).
- Residual: `src/farmbench/engine/scoring.ts#sensorCapitalCents` :361-381 — 42,000c by `sensorId`, zero at catalogue expiry; `get_sensors.residualBySensorId` agrees.

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings, exact fixes, regression scenarios, and the "Resolved since prior audit" section; [verification.md](verification.md) for the evidence record.
