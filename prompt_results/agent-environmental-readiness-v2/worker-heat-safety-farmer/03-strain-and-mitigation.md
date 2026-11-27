# Stage 3 — Strain and mitigation

**Question:** does repetitive work beyond six hours add strain hazard, does PPE clamp the rate, and do certified operators halve it?

**Source-verified — mechanics live, magnitude negligible.** `safety-system.ts#ergonomicInjuryRate` (lines 24-39) returns `min(0.002, extra × 0.00008 × (1 + max(0,fatigue)/100) × ppeFactor × (certified ? 0.75 : 1))`, where `extra = max(0, hoursWorked - ERGONOMIC_HOURS_THRESHOLD)` and `ERGONOMIC_HOURS_THRESHOLD = 6`. PPE is clamped to `[0.2, 1]` inside the helper, matching the `safetyIncidentRate` clamp (`safety-system.ts:16`). Certification halves the base rate through `safety.ts#certifiedRateMultiplier` (0.5) and applies an extra 0.75 factor to strain.

**Live caller:** `labor-system.ts#rollInjury` (lines 194-216) computes `ergonomicRate` from real `worker.shiftHours`, `worker.fatigue`, `ppeStatus(state).factor` and `isSafetyCertified(worker.certifications)`, draws on the `labor` stream and records a `strain` injury (severity `serious` when uncertified and fatigue > 60). `workerStrainExposure` (`safety-system.ts:42-67`) exposes the same strain rate through `get_safety_status`.

**Calibration problem:** at the typical 8-hour shift with fatigue 0, PPE 0.75 and certification, strain is `2 × 0.00008 × 0.75 × 0.75 ≈ 0.00009` per worker-night, capped at 0.002 only at fatigue ≈ 2400 or ~19 extra hours. Over one season a diligent, certified, PPE-stocked operator is effectively never strained; the mechanic is technically live but cannot change a decision or explain an observed injury. A hot week's injuries will almost all arrive through the `heat_stress`/`sprain` branch of `rollInjury`, not the ergonomic branch.

**Verdict:** wired and real, but uncalibrated to anything an agent can observe or profit from. **Fix:** raise the per-extra-hour coefficient and/or lower the 0.002 cap so a repeated 8–10 hour schedule produces a visible, differentiable strain rate, and publish the computed `strainRate` per worker in `get_safety_status` (already done) with a named enabling tool (`buy_ppe`, training) when it exceeds a published threshold.
