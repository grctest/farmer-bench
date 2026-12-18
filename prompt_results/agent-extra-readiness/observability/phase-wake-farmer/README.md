# Phase-wake farmer - agent-readiness audit

**Lens:** multi-day sleep wakes only for configured critical alerts.
**Persona:** an AI agent on a fixed-seed (`--seed 1`) 365-day season that requests `end_phase` with `wake_in_days` and `interrupt: critical`, expects a wake only for a genuinely critical zone, pen or withdrawal alert (never warn-level noise), and cross-checks the morning `quiet_day_hint` against the alerts actually present.
**Method:** static audit of the checkout at `/workspace/farmer-bench` under the operator brief - no tests, no season runs, no source changes. Every finding cites a file/symbol pair and its live-caller chain; no probe was run.

## Verdict

**NOT READY** for this narrow lens. The sleep tool is registered, routed and live: the dispatcher really advances the clock through `advanceSleepDays`, and `interrupt: none` and single-phase sleeps behave. But the critical zone-stress wake is unreachable, the withdrawal wake is wrong in both directions (permanent false positive after a scoped treatment, false negative for group treatments), the quiet hint is stale and blind to most alerts, and no wake evidence survives the run. The mechanic is live but not correct.

**Findings:** Critical 0, High 4, Medium 4, Low 8 - 16 total. Details in [findings-and-fixes.md](findings-and-fixes.md).

## Stage documents

| # | Stage | Document | Verdict | Headline |
|---|---|---|---|---|
| 1 | Tool exposure | [01-tool-exposure.md](01-tool-exposure.md) | WORKS-WITH-GAPS | `end_phase` registered, routed, args exposed; `wake_in_days: 1` previews a sleep it does not perform. |
| 2 | Critical ids | [02-critical-ids.md](02-critical-ids.md) | WORKS-WITH-GAPS | `criticalAlertIds` is live but ids-only; "wake-worthy" has three meanings in the tree. |
| 3 | Zone wake alerts | [03-zone-wake-alerts.md](03-zone-wake-alerts.md) | BROKEN | Critical zone stress unreachable; withdrawal alert ignores the clock and misses group treatments. |
| 4 | Wake decision | [04-wake-decision.md](04-wake-decision.md) | WORKS-WITH-GAPS | Genuinely consulted by the live sleep path; quiet fields describe the pre-sleep state. |
| 5 | Interrupt modes | [05-interrupt-modes.md](05-interrupt-modes.md) | WORKS | `none` never wakes; single-phase sleeps unchanged; `wake_in_days: 1` is the gap. |
| 6 | Quiet hint | [06-quiet-hint.md](06-quiet-hint.md) | BROKEN | Ignores non-zone alerts and named deadlines; delivered at the end of morning; stale in the sleep record. |
| 7 | Action | [07-action.md](07-action.md) | BROKEN | Withdrawal wakes cannot be resolved; zone-stress cannot be cleared; pen-health treat is weak. |
| 8 | Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | WORKS-WITH-GAPS | Days really settle, but only `simulatedDays` persists - no wake cause. |

## Top findings

1. **F01 (High)** - `ZONE_STRESS_ALERT` critical needs stress >= 0.7, but zone spray damage is capped at 0.5 and zone pest/disease have no producer. The critical zone wake can never fire.
2. **F02 (High)** - `WITHDRAWAL_ACTIVE` is raised for any individual with a past `withdrawalUntilDay` (never cleared) or an untreated infection, ignoring the tick clock the sale gate uses. After one scoped treatment, critical sleep wakes forever and the quiet hint never returns.
3. **F03 (High)** - Default/cohort treatments record a herd treatment that blocks sales but is invisible to the wake alert once individuals exist.
4. **F04 (High)** - The sleep envelope computes `quietDay`/`quiet_day_hint` from the state before the sleep; it can say "quiet" in the same response as `wakeReason: critical_alert`.

## Contracts read

The audit read the non-test `lat.md` design docs and the root `README.md`, focusing on:

- `lat.md/runner-internals.md#Phase control and reflection` - sleep parsing, `MAX_END_DAY_TRANSITIONS`, `criticalAlertIds`, reflection ordering.
- `lat.md/engine-support.md#Zones and spatial readers` - `criticalWakeAlerts`, `shouldWakeEarlyForAlerts`, `quietDayHint`.
- `lat.md/simulation.md#Sleep and multi-day advance` - parser strictness, wake reasons, reflection suppression.
- `lat.md/tool-plumbing.md` (clock group), `lat.md/providers.md` (`simulatedDays`), `lat.md/tools.md` (sleep clamp), `lat.md/core-primitives.md` (`absoluteRunDay`), `lat.md/runner-scripts.md` (documented narrow wake scope).

## Evidence labels

**source-verified** = read in this checkout (file/symbol, with live-caller chain);
**committed-artifact** = lat.md contract or committed schema table;
**runtime-probed** = none - no test, probe or season run was executed under the operator constraint;
**historical** = not used (no CHANGELOG/git history was consulted).
