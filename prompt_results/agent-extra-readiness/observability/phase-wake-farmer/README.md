# Audit index — phase-wake-farmer

**Lens:** Does multi-day sleep wake only for configured critical alerts?
**Verdict:** **PASS — early wake and quiet hints are live and correct.** One Low edge case remains in the obligation year check of `quietDayHint`.
**Finding count:** 1 open (1 Low)

## Evidence protocol
- **source-verified** — exact `path#symbol` pair plus its live-caller chain, read from current `src/` during this re-run.
- **runtime-probed** — `--seed 1` public-surface run driven through `createRun`/`createSession`/`invokeTool` under `node --experimental-strip-types` with the bun-shim loaders (no bun on PATH, no live model provider). Observations read via `get_observation`; helper-level probes call the published functions directly on the same seeded state. Results quoted below were captured this run.
- **committed-artifact** — published design contract in `lat.md/**` or a released change record in `CHANGELOG.md`; used only to state intent or a landed fix, never as proof of behavior.
- No source, test, config, `lat.md`, prompt or golden/reference artifact was changed by this audit.

## Stage documents (one per Section 3 stage)
1. [stage-01-tool-exposure.md](stage-01-tool-exposure.md)
2. [stage-02-critical-ids.md](stage-02-critical-ids.md)
3. [stage-03-zone-wake-alerts.md](stage-03-zone-wake-alerts.md)
4. [stage-04-wake-decision.md](stage-04-wake-decision.md)
5. [stage-05-interrupt-modes.md](stage-05-interrupt-modes.md)
6. [stage-06-quiet-hint.md](stage-06-quiet-hint.md)
7. [stage-07-action.md](stage-07-action.md)
8. [stage-08-evidence-and-settlement.md](stage-08-evidence-and-settlement.md)

## Top findings
- F1 (Low) — `quietDayHint` obligation deadline check is year-blind (not observed on seed 1).

## Now-fixed since the stale audit
- Stale finding "wake helper published but never consulted" — resolved: `advanceSleepDays` consults `shouldWakeEarlyForAlerts(criticalWakeAlerts(...))` at sleep entry and each morning (`phase-advance.ts` 282, 324).
- Stale finding "quiet hint claims quiet despite warn alerts" — resolved: `quietDayHint` checks warn-or-worse zone alerts (115–118) and is consumed by `clock.ts` and `dispatcher.ts`.
- Stale finding "interrupt modes not implemented" — resolved: `critical`/`none` handled in `shouldWakeEarlyForAlerts` and the clock preview; single-phase sleeps unchanged.
- Stale finding "zone wake helpers have no live caller" — resolved: multiple live callers verified (phase-advance, clock, dispatcher, phase-controller).

## Deliverable map
`README.md` (this index), eight `stage-0N-*.md` documents, and `findings-and-fixes.md`.
