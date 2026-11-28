# README — Night-passes farmer (ordered standing rules + nightly passes)

## Lens
Standing Night rules and nightly scheduler passes execute in order with observable effects.

## Persona
AI agent registering standing Night rules in Evening, advancing into Night, recording the order in which rules and scheduler passes fire and what each changes, distinguishing real work-order proposals from `no_execution_seam` notices. No live model provider was invoked.

## Deliverables index
- `01-orientation.md` — standing rules and kinds before Night
- `02-rule-kinds.md` — `AUTOMATION_RULE_KINDS` completeness
- `03-night-runner.md` — `runNightAutomations` ordered execution
- `04-tick-wiring.md` — `runTick`/call-site phase boundary
- `05-capital-rules.md` — capital automation real effects
- `06-scheduler-passes.md` — passes after standing rules
- `07-notice-seam.md` — advisory-only kinds
- `08-evidence-and-settlement.md` — probes and settlement
- `findings-and-fixes.md` — severity-ranked findings

## Bottom line (re-verified against current source)
The Night runner is live with a single caller (`createSchedulerSystem`) and produces real ledger/state effects. Only `irrigation_timer` proposes a work order; five kinds emit `no_execution_seam` unless a serviced, powered asset is installed. The Night runner now handles both rule-bound and unbound assets with explicit reasons — the stale "continuous automation contradicts rule-bound loop" finding is **now fixed** in code. The `scheduler.md:61` "after the scheduler pass" prose still contradicts the implemented order (rules fire before dispatch); `scheduler.md:45` states the correct order, so the doc is internally inconsistent.

## Evidence conventions
- **source-verified** = read directly from current `src/`/`lat.md/` this run; every claim cites `path:symbol` plus live-caller chain.
- **runtime-probed** = a `--seed 1` dispatcher probe executed this run; recorded in `08-evidence-and-settlement.md`.
- **committed-artifact** = committed docs/constants read this run.
- Advisory-only kinds and dead/published helpers count as findings, not passes.
