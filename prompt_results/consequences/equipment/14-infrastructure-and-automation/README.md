# Consequence audit — infrastructure and automation

Ditch, culvert, lane, field entrance, fence, gate, well, pump, generator, automation controls (auto_feeder, robotic_milker, irrigation_controller and others), sensors (soil_moisture_probe, farm_weather_station, yield_monitor) and energy sites (solar, wind, digester): blocked drainage, escape/predation, trafficability loss, cascading utility failure, sensor drift, energy shortfall, compliance, refusal, valuation and year persistence.

Overall verdict: **Partially functional**.

Technical result: **Partially functional — infrastructure, drainage, predation, pump, power, automation, sensor-advice and energy chains are source-verified with live callers.**.

Economic result: **Partially functional — repair, maintenance, energy and resale economics settle once-only; runoff refusal and drift-recalibration economics remain helper-only.**.

Run identity: seeds 1/2/3, ruleset standard, observability full, livestock detail herd, perturbation baseline, difficulty standard, stance pragmatist, horizon 365 days (730 days for year-boundary claims). Runtime NOT re-probed; no tests, lint, typecheck, lat check, full checks or live providers run.

Evidence classes used: **source-verified** (symbol read + caller traced), **committed-artifact** (symbol read, live Night/tool caller confirmed in source), **historical** (prior audit text, not proof). No **runtime-probed** claims in this audit.

| Gate | Result | Key evidence |
|---|---|---|
| Gate 01 | Pass | addInfrastructureAsset |
| Gate 02 | Pass | repairInfrastructureAsset |
| Gate 03 | Pass | STRUCTURE_FAILED_CONDITION_PCT |
| Gate 04 | Partially functional | infrastructureFieldGate |
| Gate 05 | Pass for implemented state; runoff/drift caller wiring is tracked in F-14-11/F-14-12. | failedInfrastructureKinds |
| Gate 06 | Pass | infrastructureOverdueDays |
| Gate 07 | Partially functional | inspectInfrastructureAsset |
| Gate 08 | Partially functional | infrastructureAssetNavCents |
| Gate 09 | Pass | postLedgerEntry |
| Gate 10 | Pass (source-only) | runNightAutomations |

## Documents
- Gates: `gate-01-triggerable-and-reachable.md` … `gate-10-repeatable-and-economical.md` in `prompt_results/consequences/equipment/14-infrastructure-and-automation/`.
- `causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md` in the same folder.
