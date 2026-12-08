# Field worker (role `field`) — entity readiness audit

- **Entity:** one hired "Field worker", role string `field`.
- **Evidence setup:** seed 42, current ruleset, opening scenario `standard`, horizon 365 days.
- **Overall verdict:** **Partially functional**.
- **Technical support:** the field worker is a real `WorkerState` paid from its own `field` band
  (1500–2600¢/h, distinct from machinery/livestock/logistics); the documented fatigue formula
  `5 × max(0, hours − 8)` and 12-point nightly recovery are exact; the 14-day onboarding ramp
  (1.25× hours) and the 1.5× vague-instruction surcharge are real inputs to chore planning and
  crew capacity; `FIELD_WORK_MIN_SKILL = 0.5` gates binding; and `soil_test` writes a pending
  result resolved 1–3 days later.
- **Economic result:** ramp and vague-instruction inefficiency are economically visible (a new,
  vaguely-instructed hand consumes more hours for the same pay basis). Field-worker profitability
  is not inferred from one seed; the 365-day run was not re-probed.

## Files

| File | Covers |
|---|---|
| `stage-01-04-identity-assignment-skills-scheduling.md` | stages 1–4 |
| `stage-05-08-authority-payroll-safety-performance.md` | stages 5–8 |
| `stage-09-12-duties-failure-observation-economics.md` | stages 9–12 |
| `findings-and-fixes.md` | ranked findings FLD-01.. |
| `verification.md` | verified / not verified, rg patterns, evidence classes |

## Verdict summary

| Aspect | Result |
|---|---|
| Role `field`, own wage band | Pass (`labour.json:9-13`) |
| Wage validation within band | Pass (`WAGE_OUT_OF_BAND`) |
| Fatigue `5 × max(0, h−8)`, night −12 | Pass (exact) |
| 14-day ramp 1.25×, vague 1.5× | Pass, but ramp is 14–16 days and only for skill<0.8 (FLD-01) |
| `FIELD_WORK_MIN_SKILL = 0.5` at binding | Pass |
| `soil_test` 1–3 day latency | Pass; pending result is field-scoped (see stage 9) |
| Speciality gates | `stockperson` is always a hard gate; `spray` is hard-gated with its certs; other mapped specialties grade only (FLD-03, scope corrected) |
| Runtime 365-day run | **Not re-probed** |

## Enhancement pass

- Verdict unchanged: Partially functional -> Partially functional (technical support); economic
  result still not asserted from one seed.
- FLD-01, FLD-02 and FLD-04 re-verified at their current source locations; FLD-03 corrected in
  scope (spray is a second hard specialty gate when its certifications apply) with severity
  unchanged at Low.
- Counts: confirmed 3 · corrected 1 · invalidated 0 · new 0. Runtime not re-probed.
