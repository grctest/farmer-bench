# Stage 3 — Strain and mitigation

Repetitive work past 6 hours adds a strain hazard; PPE clamps the rate and certification cuts it. **Works; published mitigation constant differs between the two rate functions.** [source-verified] [runtime-probed]

- `ERGONOMIC_HOURS_THRESHOLD = 6`; `ergonomicInjuryRate` adds `extra * 0.00008 * (1 + fatigue/100) * ppeFactor * (certified ? 0.75 : 1)`, capped at 0.002, PPE clamped to 0.2–1 — `src/farmbench/engine/safety-system.ts:20-39`.
- `safetyIncidentRate` = `applyCertifiedDiscount(baseRate, certified) * (1 + fatigue/100) * clamp(ppeFactor, 0.2..1)` — `safety-system.ts:7-18`; `certifiedRateMultiplier = 0.5` — `src/farmbench/engine/safety.ts:5-16`.
- Both are consumed live by `rollInjury` in the Night labour pass — `src/farmbench/engine/labor-system.ts:194-220`. `workerStrainExposure` also publishes the per-worker view to `get_safety_status` (`observe.ts:1383-1385`) and to the labour read (`src/farmbench/tools/registry/labor.ts:2063`).
- Runtime probe: `ergonomicInjuryRate(5,50)=0`, `(8,50)=0.00024`, `(8,50,PPE0.75,cert)=0.000135`. [runtime-probed]
- Design intent: `lat.md/environmental-systems.md#Worker safety` states certified operators halve the **safety incident** rate; that statement is true for `safetyIncidentRate`. [committed-artifact]

Gap (F4): ergonomic mitigation is `0.75` (`safety-system.ts:34`), not the `0.5` applied to the incident rate. The docs describe a single "certified halving" without qualifying the strain branch, so telemetry and the written contract disagree.
