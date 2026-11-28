# README — Zone-commit farmer (exactly-once per-zone composition)

## Lens
Per-zone effects compose exactly once into the whole-field multiplier. Standard runs have no zones (`README.md#Rulesets`); zone commit is the `realism_v1` path driven by `createSchedulerSystem`.

## Persona
AI agent running a 365-day season through public tools with `--seed 1`, completing zones of a field work order, watching the multiplied field effect after each commit and retrying a completion to test idempotency. No live model provider was invoked.

## Deliverables index
- `01-orientation.md` — zone coverage + effect visibility before commit
- `02-zone-factor.md` — `zoneFactor` feeds the real multiplier
- `03-completion.md` — `applyZoneCompletion` folds one zone
- `04-idempotency.md` — repeated completion is a no-op
- `05-partial-coverage.md` — commit refused until coverage is full
- `06-composition.md` — whole-field effect equals composed factors
- `07-spatial-health.md` — spatial-health consequence, once only
- `08-evidence-and-settlement.md` — probes and settlement
- `findings-and-fixes.md` — severity-ranked findings

## Bottom line (re-verified against current source)
Composition math and live-path idempotency are real and correct (source-verified). The decisive gaps remain: `applyZoneCompletion` does **not** stamp the commit bit itself (the doc's "stamps first" claim is wrong and `void commitZone` is dead), and no public observation exposes the composed multiplier or a spatial-health delta. `scheduler.md` now documents D/E gating and memo-only spatial health; those two stale doc claims are **now fixed** in the docs but still leave an agent-visible observability gap.

## Evidence conventions
- **source-verified** = read directly from current `src/` or `lat.md/` in this run; every claim cites `path:symbol` plus its live-caller chain.
- **runtime-probed** = a `--seed 1` dispatcher/script probe was executed in this run; command and result recorded in `08-evidence-and-settlement.md`.
- **committed-artifact** = a committed file (docs, reference JSON, published constants) read in this run.
- A published helper with no in-repo caller, an advisory-only notice, or a metric that cannot change a decision is recorded as a finding, not a pass.
