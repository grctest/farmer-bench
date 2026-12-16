# Phase wake - agent-readiness audit

Lens: multi-day sleep wakes only for configured critical alerts.
Persona: an AI agent on a fixed-seed (`--seed 1`) season requests multi-day
sleeps with `interrupt: critical`, checks that only a genuinely critical zone,
pen or withdrawal alert shortens the sleep, and cross-checks the morning
`quiet_day_hint` against the alerts actually present.

**Verdict: READY-WITH-GAPS.** Sleep parsing, early wake and the quiet hint are all live and consulted by the real phase-advance path and the clock tool. But the wake-worthy set is only zone/pen/withdrawal alerts - a critical barn-fire or margin alert does not wake - and the quiet hint ignores non-zone alerts and notices.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Tool exposure | [01-tool-exposure.md](01-tool-exposure.md) | `end_day`/`end_phase` registered; sleep parsed by dispatcher. |
| 2 | Critical ids | [02-critical-ids.md](02-critical-ids.md) | `criticalAlertIds` = ids of wake-worthy zone alerts. |
| 3 | Zone wake alerts | [03-zone-wake-alerts.md](03-zone-wake-alerts.md) | Critical zone/pen or any withdrawal. |
| 4 | Wake decision | [04-wake-decision.md](04-wake-decision.md) | Consumed by `advanceSleepDays` and the clock preview. |
| 5 | Interrupt modes | [05-interrupt-modes.md](05-interrupt-modes.md) | `none` never wakes; single-phase unchanged. |
| 6 | Quiet hint | [06-quiet-hint.md](06-quiet-hint.md) | Null on unfinished work/near deadline/zone warn. |
| 7 | Action | [07-action.md](07-action.md) | Woken agent resolves via the alert's tool. |
| 8 | Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | No committed wake probe. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed
doc/artifact; **runtime-probed** = none (no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
