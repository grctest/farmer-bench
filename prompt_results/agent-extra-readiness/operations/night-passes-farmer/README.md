# README — Night-passes farmer (ordered standing rules + nightly passes)

## Lens
Standing Night rules and nightly scheduler passes execute in order with observable effects.

## Persona
AI agent registering standing Night rules in Evening, advancing into Night and recording the order in which rules and scheduler passes fire and what each changes, distinguishing real work-order proposals from `no_execution_seam` notices.

## Deliverables index
- `01-orientation.md` — standing rules and kinds before Night
- `02-rule-kinds.md` — AUTOMATION_RULE_KINDS completeness
- `03-night-runner.md` — runNightAutomations ordered execution
- `04-tick-wiring.md` — runTick/call-site phase boundary
- `05-capital-rules.md` — capital automation real effects
- `06-scheduler-passes.md` — passes after standing rules
- `07-notice-seam.md` — advisory-only kinds
- `08-evidence-and-settlement.md` — fixed-seed evidence
- `findings-and-fixes.md` — severity-ranked findings

## Bottom line
The Night runner is live with one caller and produces real ledger/state effects, but only `irrigation_timer` proposes a work order; five kinds emit `no_execution_seam` without an installed serviced asset. Two doc claims (rule order vs scheduler pass; unconditional continuous automation) are stale.

## Evidence conventions
- **Source-verified** = read directly from `src/` or `lat.md/` at audit time; every claim cites `path:symbol` plus its live-caller chain.
- **Runtime-probed** = an actual command was executed for this audit (listed in `08-evidence-and-settlement.md` and `findings-and-fixes.md`).
- **Not probed** = no runtime command was run for that claim; do not treat it as empirically confirmed.
- A published helper with no in-repo caller, an advisory-only notice, or a metric that cannot change a decision is recorded as a finding, not a pass.
