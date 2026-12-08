# Equipment operator (role `operator`) — entity readiness audit

- **Entity:** one hired "Equipment operator", role string `operator` (default hireable role).
- **Evidence setup:** seed 42, current ruleset, opening scenario `standard`, horizon 365 days.
- **Overall verdict:** **Partially functional -> Partially functional (re-confirmed in the enhancement pass).**
- **Enhancement pass:** 3 confirmed, 1 corrected (OPE-03 gap closed), 0 invalidated, 0 new. No
  runtime probe was authorized; every disposition is source-verified.
- **Technical support:** the operator is the default hire, is created as a real `WorkerState`, is
  validated against its catalog band, is gated by `operatorQualifiedForOperation` (specialty,
  skill floors, spray certs, CDL/exemption, spend authority), accrues fatigue, is capped at
  `shiftHours × 1.5`, and settles wages once with 1.5× overtime. Cold-start/calibration gates live
  in `scheduler/machine-capability.ts` and were only partially traced.
- **Economic result:** wages and overtime are real cash costs against the `machinery` band
  (1800–3200¢/h); the prompt's "1500–3200¢" validation range is a stale generalization (the band
  is enforced per role). Operator profitability is not inferred from one seed.

## Files

| File | Covers |
|---|---|
| `stage-01-04-identity-assignment-skills-scheduling.md` | stages 1–4 |
| `stage-05-08-authority-payroll-safety-performance.md` | stages 5–8 |
| `stage-09-12-duties-failure-observation-economics.md` | stages 9–12 |
| `findings-and-fixes.md` | ranked findings OPE-01.. |
| `verification.md` | verified / not verified, rg patterns, evidence classes |

## Verdict summary

| Aspect | Result |
|---|---|
| Default hireable role = `operator` | Pass (`registry/labor.ts:340`) |
| Wage band `machinery` 1800–3200 vs role `operator` | Mismatch, resolved by `ROLE_WAGE_BAND` (OPE-01) |
| Skill 0.3–2.0 (default 1), shift ≤12 (default 8), morale 75, fatigue 0, reliability 0.6–0.98, no-show 0–0.4 | Pass |
| Spray certs (sprayer_applicator + wps_handler) | Pass at scheduler |
| Haul skill 0.5 + CDL/exemption | Pass |
| `machine_operator` specialty minSkill 0.6 | Pass |
| `OPERATOR_EXHAUSTED` at fatigue ≥90 | Pass |
| shiftHours × 1.5 cap / 1.5× overtime | Pass; per-tick 2 h charge is coarse (OPE-02) |
| Cold start / calibration | Cold start enforced pre-bind; calibration advisory only (OPE-03) |
| Runtime 365-day run | **Not re-probed** |
