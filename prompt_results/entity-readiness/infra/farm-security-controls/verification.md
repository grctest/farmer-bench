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
