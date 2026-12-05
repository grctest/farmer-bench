# 87 Stage 3 — Onboarding

Gate: **Functional** (source-verified). H-03 resolved as prompt notes state — re-verified, not re-reported.

## Evidence matrix

| Element | Finding | Evidence |
|---|---|---|
| Ramp definition | `onboardingRampDays`: skill≥0.8 ⇒ 0; else 14d (+2 in planting/harvest/calving phases) | `labour-ramp.ts:54-64` |
| Elapsed completion | `onboardingRampDaysRemaining = max(0,total-elapsedHireDays(hiredYear,hiredDay,clock))` using persisted hire stamps | ibid. 33-77 |
| Hire publication | hire response publishes `onboardingDays` + `rampDaysRemaining` | `labor.ts:718-723` |
| Consumers | chore pricing `planChore` (hours ×1.25 while ramping), scheduler capacity reciprocal factor, observation alerts crew readout | `task-assignments.ts:915-982`; `scheduler/capacity.ts:378`; `observe-alerts.ts:3182` |
| Recovery | factor drops to 1.0 when remaining hits 0 (elapsed-driven, no extra tool) | `labour-ramp.ts:87-95` |

## Trace notes
- Remaining-days total recomputes from *current* phase each read (peak extension can appear/disappear as phase changes) — behaviour is documented by the formula; not scored as a defect, but agents may see remaining rise by 2 when a peak phase starts. Low note in H-07.
- Repeated hires: each worker carries own stamps; no global ramp state. Correct.
All source-verified; runtime not re-probed.
