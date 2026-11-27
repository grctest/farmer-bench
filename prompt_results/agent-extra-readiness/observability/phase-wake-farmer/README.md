# Audit index — phase-wake farmer

**Lens:** do multi-day sleeps wake only for configured critical alerts, and is the morning quiet-day hint truthful?
**Verdict:** **MOSTLY WORKS.** The wake helpers have live callers in both the sleep preview and the actual phase-advance path; `critical`/`none` modes and single-phase sleeps behave as documented; `quietDayHint` is null whenever a warn-or-worse zone alert exists. Two gaps: the alert that triggers the wake names no enabling tool, and a warn-level `WITHDRAWAL_ACTIVE` is wake-worthy by design despite not being labelled critical.

## Evidence protocol
- **Source-verified** = exact file/symbol + live caller chain.
- **Runtime-probed** = `node --experimental-strip-types` (Bun shim), canonical opening (`seed:'1'`), plus a realism-style state with a critical zone, critical pen cohort and treated individual; direct calls to `criticalAlertIds`, `criticalWakeAlerts`, `shouldWakeEarlyForAlerts`, `quietDayHint` and `buildObservation`. **No dispatcher sleep round executed.**

## Stage documents
1. [stage-01 — Tool exposure](stage-01-tool-exposure.md)
2. [stage-02 — Critical ids](stage-02-critical-ids.md)
3. [stage-03 — Zone wake alerts](stage-03-zone-wake-alerts.md)
4. [stage-04 — Wake decision](stage-04-wake-decision.md)
5. [stage-05 — Interrupt modes](stage-05-interrupt-modes.md)
6. [stage-06 — Quiet hint](stage-06-quiet-hint.md)
7. [stage-07 — Action](stage-07-action.md)
8. [stage-08 — Evidence and settlement](stage-08-evidence-and-settlement.md)

## Headline findings
See [findings-and-fixes.md](findings-and-fixes.md): 1 High (wake-worthy alerts carry no enabling tool), 2 Low (warn-level withdrawal wakes; quiet hint omitted rather than explicit false), plus source-verified pass on the live wake path.

## Design anchors
`lat.md/runner-internals.md#Phase control and reflection` and `lat.md/engine-support.md#Zones and spatial readers`; `lat.md/simulation.md#Sleep and multi-day advance`.
