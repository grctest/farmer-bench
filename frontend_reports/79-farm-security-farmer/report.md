# The farm-security farmer

## Verdict

Playable with manual fallback - all five security tools plus power/automation reads exist in the session surface, but Guided Farm has no security actions and Manual offers no site list, control picker, alarm queue or coverage view, so deterrence is managed by typing ids.

## Player loop

Read installed controls, open alarms, patrol recency, deterrence and power at each site; install lights/alarms/locks/GPS where the expected loss is highest; patrol on a seven-day clock; raise and investigate alarms; compare avoided losses against control and response costs.

## Required actions

- Orientation: `get_security_status`, `get_observation`, `get_automation_status`, `get_power_status`
- Installation: `install_security_control` (`siteId`, `controlId` = lighting/alarm/lock/gps_tracker)
- Patrols: `run_security_patrol` (`siteId`)
- Alarms: `raise_security_alarm` (`siteId`), `investigate_security_alarm` (`alarmId`)
- Enabling: `refuel_generator`, `repair_infrastructure_asset`, `buy_sensor`, `buy_automation`

## UX coverage

| Action | Guided Farm | Manual | AI | Gap |
| --- | --- | --- | --- | --- |
| Security status | No | Yes | Automated | No site list or coverage view; inbox text only |
| Install control | No | Yes, but `siteId`/`controlId` are typed | Automated | No site or control picker; no cost/expected-loss preview |
| Patrol | No | Yes, `siteId` typed | Automated | Seven-day clock not displayed |
| Raise alarm | No | Yes, `siteId` typed | Automated | No reason or severity choice |
| Investigate alarm | No | Yes, `alarmId` typed | Automated | No alarm queue; alarm ids come from raw output |
| Power / automation status | No | Yes | Automated | No power or coverage panel |
| Losses / ledger | Header only | Tool reads | Automated | No theft-loss or deterrence readout |

## Critical gaps

- The Guided catalog has no security action at all; the persona is invisible in the default mode.
- `siteId`, `controlId` and `alarmId` are free-text inputs with no source of truth in `TurnContext` (which projects fields, herds, work orders, machines, workers, housings, inventory, crops, products only). The player must extract ids from raw status output.
- There is no alarm queue or high-severity surface beyond generic alerts; uninvestigated alarms are not grouped or linked to an Investigate action.
- Deterrence math is hidden: installed controls, condition, power availability, camera service and patrol recency are not combined into any visible factor, so the player cannot tell whether a patrol or a lock is better value.
- Theft losses and control costs are not summarized; only cash in the header moves.
- No seed input in either human form; the AI cockpit cannot be told to run this loss-prevention policy.

## Recommended UX

- Add a Security card: site list with controls installed, coverage gaps, deterrence estimate, open alarms, last patrol, and power state.
- Install-control dialog: site picker -> control picker with cost and expected-loss reduction -> confirm.
- Alarm queue with severity, age, Investigate button and one-time resolution receipt.
- Patrol button with the seven-day clock and a "protected until day N" badge.
- Show a season loss-vs-spend summary in the journal money tab.

## Priority

P1: security card, site/control pickers and alarm queue. P2: deterrence and patrol clock display. P3: loss-vs-spend summary and seed input.

## Acceptance script

1. Start a farm with buildings; open Manual and run `get_security_status`; confirm sites and controls are listed.
2. Install a lock at a site with `siteId`/`controlId`; confirm cash falls and the control persists.
3. Run a patrol; confirm the cost posts and a seven-day protection window.
4. Raise an alarm and confirm it appears as a high-severity alert.
5. Investigate the alarm by id; confirm the alert clears once and the response cost posts.
6. Advance seven days and confirm patrol protection decays.
7. Compare cash before/after a theft night with and without controls. Record that no security action exists in Guided Farm.

## Core dependencies (out of scope)

- F1 remains open: `theftNight` calls `theftDeterrenceFactor(next)` without `siteId`, so a patrol at site A still protects site B.
- F3: theft loss is cash-capped with no receivable.
- Control caps, deterrence math and alarm record caps are engine rules.
