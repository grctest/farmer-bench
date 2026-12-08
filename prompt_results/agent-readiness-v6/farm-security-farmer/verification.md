# Verification - farm-security farmer

## What verified

- `SECURITY_CONTROLS`, `installSecurityControl`, `runSecurityPatrol`,
  `raiseSecurityAlarm`, `investigateSecurityAlarm`, `securityAlerts`,
  `theftDeterrenceFactor`, `theftExposureFactor`, `securityStatusView`
  (`src/farmbench/engine/farm-security.ts`).
- Tool entries, phases and aliases (`src/farmbench/tools/registry/farm-security.ts`).
- `theftNight` (`src/farmbench/engine/finance/transfers-night.ts:161-221`)
  and its caller (`src/farmbench/engine/finance-system.ts:185`).
- `powerAvailable` (`src/farmbench/engine/power-system.ts:215`),
  `installedSecurityCameras` (`src/farmbench/engine/automation-assets.ts:296`).
- `assertSecurityState`
  (`src/farmbench/engine/state/invariants-extra.ts:1604`).

## What did not verify

- No runtime dispatcher probe; no `bun test`, check chain or model provider.
- Economic viability over 365 days.

## rg queries used

- `function theftNight|theftDeterrenceFactor|export function powerAvailable|export function installedSecurityCameras|export function assertSecurityState`
- `securityNight|theftNight|security\.controls|conditionPct.*security|repair.*security|maintain.*security`

## Evidence summary

| Claim | Class |
| --- | --- |
| Theft loss is deterrence-scaled and cash-capped | source-verified |
| Uncovered theft posts an obligation | source-verified |
| Patrol credit is never applied in theft | source-verified |
| Controls expire at 365 days with no renewal | source-verified |
| Alarm cap frees investigated records | source-verified |
| Persona profitability | not verifiable |

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime "not re-probed".

## Enhancement pass

- Re-verified in current source: S1 `theftNight` calls
  `theftDeterrenceFactor(next)` with no site (`transfers-night.ts:179`) while
  the patrol term requires a site (`farm-security.ts:498-500`); S2
  `persistenceDays: 365` (`:22-51`) with a permanent duplicate guard and cap
  (`:210-216`); S3 status/theft disagreement (`:527-548`) and
  `openAlarms = securityAlerts(state).length` (`:542`, perimeter alert at
  `:585-595`); S4 `powerAvailable` has no site parameter
  (`power-system.ts:215-224`); S5 the only control `conditionPct` writer is
  install (`farm-security.ts:227`).
- Carried items: F4 alarm cap pruning confirmed (`farm-security.ts:323-344`);
  F3 uncovered theft obligation confirmed (`transfers-night.ts:209-218`).
- Could not re-verify: protected-vs-unprotected season economics and any
  runtime theft draw - runtime not re-probed.
- Queries/reads used: `farm-security.ts` (whole file), `transfers-night.ts`
  (theft section), `power-system.ts:190-250`, `automation-assets.ts:270-330`,
  `invariants-extra.ts:1590-1660`, `registry/farm-security.ts` (whole file),
  plus grep for `conditionPct` across `src/farmbench`.
- Evidence-class summary: source-verified - S1-S5 and both carried items;
  runtime-probed - 0; committed-artifact - 0; historical - none newly used.
