# Verification — resilient-power/automation farmer

## What was verified

- `src/farmbench/engine/power-system.ts` read in full (power state, generator usability,
  load, availability factor, outage reporting, nightly burn, export settlement, reserve alert).
- `src/farmbench/engine/automation-assets.ts:146-275` and `:460-569` (purchase gates,
  duplicate refusal, wear, service, sale and generator-capacity clearing).
- Symbol searches for generator/auto-transfer and carry-over resume functions across
  `src/farmbench/engine`.

## What was NOT verified

- Runtime behaviour of power/automation/carry-over paths (not re-probed).
- Full bodies of `automation.ts#runNightAutomations`, `automation-effects.ts#applyAutomationEffect`,
  `scheduler/carry-over.ts#autoResumeDecision` beyond the searched signatures and comments.
- Exact `scoring.ts#assembleNav` residual formula (read via symbols, not full body).
- 365-day repeated-outage vs no-backup economics.

## rg queries used

- `export function buyAutomationAsset|export function serviceAutomationAsset|export function sellAutomationAsset|generator_auto_transfer|GENERATOR_REGISTRATION`
- `export function autoResumeDecision|export function resumeConditionsMet|export function applyResumeCancel|pause`

## Evidence summary

| Class | Count |
|---|---|
| source-verified | M-39-A, L-39-B |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | M-39-1 (carried lead; does not reproduce in current source) |

## Fixed setup

seed 42, current ruleset, opening scenario `standard diversified farm`, horizon 365 days,
runtime **not re-probed**.
