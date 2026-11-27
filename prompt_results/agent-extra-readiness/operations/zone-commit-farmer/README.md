# README — Zone-commit farmer (exactly-once per-zone composition)

## Lens
Per-zone effects compose exactly once into the whole-field multiplier. Standard runs have no zones (`README.md#Rulesets`); zone commit is a `realism_v1` path fed by `createSchedulerSystem`.

## Persona
AI agent running a 365-day season through public tools with `--seed 1`, completing zones of a field work order, watching the whole-field multiplier after each commit and retrying a completion to test idempotency.

## Deliverables index
- `01-orientation.md` — zone coverage + multiplier visibility before commit
- `02-zone-factor.md` — zoneFactor reflects real per-zone effect
- `03-completion.md` — applyZoneCompletion folds exactly one zone
- `04-idempotency.md` — repeated completion is a no-op
- `05-partial-coverage.md` — commit refused until coverage full
- `06-composition.md` — whole-field multiplier equals composed factors
- `07-spatial-health.md` — spatial-health effect, once only
- `08-evidence-and-settlement.md` — fixed-seed evidence
- `findings-and-fixes.md` — severity-ranked findings

## Bottom line
Composition math and idempotency are live and correct (source-verified and runtime-probed on a synthetic order). The `stamps the bit first` documentation claim is stale, `applyZoneCompletion` carries a dead `void commitZone`, and the spatial-health effect is memo-only with no agent-visible observation field.

## Evidence conventions
- **Source-verified** = read directly from `src/` or `lat.md/` at audit time; every claim cites `path:symbol` plus its live-caller chain.
- **Runtime-probed** = an actual command was executed for this audit (listed in `08-evidence-and-settlement.md` and `findings-and-fixes.md`).
- **Not probed** = no runtime command was run for that claim; do not treat it as empirically confirmed.
- A published helper with no in-repo caller, an advisory-only notice, or a metric that cannot change a decision is recorded as a finding, not a pass.
