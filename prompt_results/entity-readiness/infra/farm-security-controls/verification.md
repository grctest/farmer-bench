# Verification - farm security controls

## Fixed evidence setup

Seed **42**, current ruleset, "standard diversified farm", horizon **365 days**. No
harness/dispatcher probe (not authorized); runtime **not re-probed**.

## What was verified

Read the prompt's design docs, then traced source: `engine/farm-security.ts`,
`tools/registry/farm-security.ts`, `engine/finance/transfers-night.ts`,
`engine/finance-system.ts`, `engine/events.ts`, `engine/events-breadth.ts`,
`engine/infrastructure-assets.ts` (service factor), `engine/automation-assets.ts`
(camera check), `engine/power-system.ts`, `engine/ledger.ts`.

## What could not be verified

- A fixed-seed 365-day entity margin (requires the harness).
- Whether a theft event actually occurs in a given seed (not run).
- Camera servicability/power filtering inside `installedSecurityCameras` (out of the
  entity's core loop; only the factor's camera term was read).

## Commands / queries

`rg` is unavailable (`rg: command not found`); equivalent Grep tool / `grep -rn`:

- `SECURITY_CONTROLS|installSecurityControl|theftDeterrenceFactor|runSecurityPatrol|raiseSecurityAlarm|investigateSecurityAlarm|theft`
- `theftDeterrenceFactor|theftLoss|theft`
- `id: 'theft'|theft:`
- `name: '|order:|action:` in `tools/registry/farm-security.ts`

## Evidence-class summary

| Class | Count |
| --- | --- |
| source-verified findings | 8 |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

Prompt-note corrections: F-S1's "duplicate install is not refused" does **not**
reproduce - `farm-security.ts:210-213` refuses same site+control; the remaining issue
is cross-site stacking (FS-02). F-S2 (no fixed-seed margin) still stands.

## Findings by severity

Critical 0, High 1 (FS-01), Medium 4 (FS-02..FS-05), Low 3 (FS-06..FS-08).

## Enhancement pass

Re-verified in current source (runtime not re-probed; seed 42, current ruleset, "standard
diversified farm", 365 days):

- `farm-security.ts`: catalog `:22-51`, duplicate guard `:210-213`, install `:196-264`, patrol
  `:267-309`, alarm `:312-376`, investigate `:379-427`, deterrence `:469-503`, status view
  `:507-557`.
- `finance/transfers-night.ts:160-221` (`theftNight`, factor call at `:179`).
- `events.ts:766-806` (theft once per year, day at `:776-793`).
- `community.ts:1113-1167, :1326-1363` (alarm complaints and investigation standing credit).
- `tools/registry/farm-security.ts:18-139`; `tools/registry.ts:601-624` (generated schema);
  `tools/input-schema-fallbacks.ts:778-936, :973-992` (`siteId` in COMMON keys).

Could not be re-verified: a fixed-seed 365-day entity margin; whether theft actually fires in a
given seed; camera power/service filtering inside `installedSecurityCameras` (out of the core
loop).

Queries used: `grep` for `investigated`, `theftDeterrenceFactor|securityStatusView`,
`conditionPct`, `install_security_control|run_security_patrol|raise_security_alarm|investigate_security_alarm`;
direct `read` of farm-security.ts, registry/farm-security.ts, transfers-night.ts, events.ts,
community.ts and the schema fallback authority.

Evidence-class summary: 8 findings source-verified (6 confirmed, 2 corrected); 0
committed-artifact; 0 runtime-probed; 0 new.
