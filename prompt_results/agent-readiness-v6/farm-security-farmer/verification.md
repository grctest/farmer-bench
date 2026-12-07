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
