# Farm-security farmer audit

Scope: the narrow loss-prevention strategy - installing lights, alarms,
locks and GPS trackers, running patrols, and raising/investigating alarms so
theft losses fall. Source-first from `src/farmbench`.

## Overall verdict

**Partially functional.**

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
