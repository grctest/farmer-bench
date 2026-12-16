# Stage 5 — Rejection taxonomy

**Verdict: partially functioning.** Every reason has a traced path, but the blocking set is wider than documented and policy default contradicts the tool text.

## Evidence matrix

| Reason | Public path | Class |
|---|---|---|
| PHI | blocks (BLOCKING_LABEL_REASONS) | source-verified |
| REI | blocks at creation; activation has a separate REI gate with supervisor override | source-verified |
| PLANT_BACK | blocks when plant-back is known | source-verified |
| BUFFER | blocks | source-verified |
| CROP_UNLABELED | blocks (extra vs the documented four) | source-verified |
| STAGE_CUTOFF, POLLINATOR, MAX_RATE, ANNUAL_RATE, RUP_UNCERTIFIED, WIND_SPEED, DRIFT_OFF_TARGET, RAINFAST, INVERSION | block only under strict policy | source-verified |
| STAGE_WINDOW, TEMPERATURE | book + record violation (not in either blocking set) | source-verified |

## Trace

- Sets: `BLOCKING_LABEL_REASONS` (`work-order-label-checks.ts:246`), `STRICT_BLOCKING_LABEL_REASONS` (261), `isBlockingLabelReason` (275).
- Policy: `strictLabelPolicy` (307) reads `legal.labelPolicy` then `runConfig.labelPolicy`; defaults to `true`.
- Booked path: `applySprayLabelChecks` (64) records every non-blocking reason via `recordViolation` and pushes warnings; under-rate (<85% max) trains resistance.
- Activation REI: `reiEntryBlocked` + `reiOverrideConsequence` (`registry-work-order-activation.ts:739,766`); `SAFETY_BLOCK` without a logged supervisor override; override records a violation and notice.
- `reiEntryOutcome` (`crop-interventions.ts:457`) has no production caller.

## Notes

- LA-2: the `spray_field` description says "standard prices ... while still booking the pass; pass strict ... to hard-block", but with no `labelPolicy` configured the code is strict. There is no public argument or tool that sets `labelPolicy` (only `runConfig` at run creation), so the standard mode is effectively unreachable from the public surface.
- LA-5: `CROP_UNLABELED` blocks even in standard mode; the documented four-reason taxonomy omits it.
- LA-6: at `work-order-planning.ts:456-464`, `bufferM`/`buffer_m`/`buffer` are parsed as the *distance to sensitive*, while `bufferMRequired`/`zoneBufferM`/`requiredBufferM` are the *required setback* that then overrides the label (LA-1).
