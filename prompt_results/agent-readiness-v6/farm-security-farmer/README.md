# Farm-security farmer audit

Scope: the narrow loss-prevention strategy - installing lights, alarms,
locks and GPS trackers, running patrols, and raising/investigating alarms so
theft losses fall. Source-first from `src/farmbench`.

## Overall verdict

**Partially functional** -> **Partially functional** (unchanged by the enhancement pass).

### Enhancement pass

All five findings re-verified against current source: S1 (`transfers-night.ts:179` + `farm-security.ts:498-500`), S2 (`SECURITY_CONTROLS:22-51`, `installSecurityControl:210-216`), S3 (`securityStatusView:527-548`, `openAlarms:542`), S4 (`powerAvailable` is farm-wide, `power-system.ts:215-224`), S5 (`conditionPct` written only at install, `farm-security.ts:227`). The carried F4 alarm-cap fix is confirmed (`raiseSecurityAlarm:323-333`). No new findings.

Counts: 5 confirmed / 0 corrected / 0 invalidated / 0 new.

- Technical support: installation, alarm raising/investigation and the
  theft-loss settlement (with uncovered obligation) are live. But patrols
  never reduce theft because the theft path calls the deterrence factor
  without a site, and installed controls silently stop protecting after 365
  days with no renewal path.
- Economic viability: **not established**. No fixed-seed 365-day run was
  executed (runtime not re-probed).

## Evidence and setup

Seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days; runtime **not re-probed**.

## Stage documents

| Stage | Document | Result |
| --- | --- | --- |
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional |
| 2 Installation | [stage-2-installation.md](stage-2-installation.md) | Partially functional |
| 3 Patrols | [stage-3-patrols.md](stage-3-patrols.md) | Not functional (theft credit) |
| 4 Alarms | [stage-4-alarms.md](stage-4-alarms.md) | Functional |
| 5 Deterrence math | [stage-5-deterrence-math.md](stage-5-deterrence-math.md) | Partially functional |
| 6 Losses | [stage-6-losses.md](stage-6-losses.md) | Functional |
| 7 Profit and repeatability | [stage-7-profit-and-repeatability.md](stage-7-profit-and-repeatability.md) | Not verifiable (economic) |

Findings: [findings-and-fixes.md](findings-and-fixes.md).
Verification: [verification.md](verification.md).
