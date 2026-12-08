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

## Enhancement pass

Re-verified against current source (all **source-verified**; runtime not re-probed):

- **M-39-A:** `power-system.ts#advancePowerNight` (342-415) still sets `carrying` from
  `generatorUsable` only (`:351`) while `#powerAvailable` (`:215-224`) enforces
  `generatorKw * generatorInfrastructureFactor >= installedAutomationLoadKw`; burn/ledger
  `:353-372`; Night caller `automation.ts:797`. Confirmed; fix valid as written.
- **L-39-B:** `automation-assets.ts#serviceAutomationAsset` (462-503) debits `equipment`
  (`:476-484`); `#sellAutomationAsset` credits `equipment` for condition-priced proceeds
  (`:515-530`). Corrected the NAV claim: `scoring.ts#automationCapitalCents` (221-231) is
  condition-based and `#assembleNav` (674) applies it at `:692`; the machinery bucket is
  machine resale value (`:574-577`), so the `equipment` ledger balance is not a NAV input.
  The profit/income-statement defect stands.
- **M-39-1 carried lead:** `power-system.ts#generatorUsable` (`:132-152`) still returns true
  when `automationAssets` exists with no `generator_auto_transfer` asset (`:143-147`); it
  only fails on a present-but-worn transfer asset (`:148-151`). Does not reproduce.
- **NEW-01:** `automation-assets.ts#automationLoadWithinBackup` (289-293) omits
  `generatorInfrastructureFactor`, consumed at `tools/registry/operations.ts:766` and
  `observe-views.ts:1588`.

Could not re-verify: runtime power/automation/carry-over behaviour and 365-day economics
(no dispatcher probe authorized).

Reads/greps used in this pass:

- read `src/farmbench/engine/power-system.ts` (full), `src/farmbench/engine/automation-assets.ts`
  (full), `automation.ts:470-812`, `scheduler/carry-over.ts:80-119,620-780`,
  `scoring.ts:200-250,460-505,540-610,595-705`, `tools/registry/operations.ts:700-894`,
  `tools/registry/infrastructure.ts:100-240`, `lat.md/land-water.md`
- grep `advancePowerNight|runNightAutomations`, `automationLoadWithinBackup`,
  `automationCapitalCents|sensorCapitalCents|assembleNav`,
  `paused_operator|paused_weather|paused_zone_blocked`, `get_power_status`

Evidence-class summary for this pass: source-verified for every re-checked claim;
committed-artifact 0; runtime-probed 0; historical = M-39-1.
