# README — Locks-deadlines-dryrun farmer (phase locks, deadline visibility, dry-run previews)

## Lens
Three-strike locks, deadline/lock visibility and dry-run previews protect the agent.

## Persona
AI agent triggering repeated failures to reach the three-strike lock, reading deadlines from observations, and previewing actions with a dry run to verify live state is untouched.

## Deliverables index
- `01-orientation.md` — deadlines and active locks in observations
- `02-tool-invocation.md` — documented codes for blocked/locked calls
- `03-lock-metadata.md` — lockedUntilPhase reporting
- `04-dry-run-support.md` — toolAcceptsDryRun gating
- `05-dry-run-wrapper.md` — withDryRun no live mutation
- `06-dry-run-invoke.md` — invokeDryRun faithful preview
- `07-observation-rebuild.md` — observation after each call
- `08-evidence-and-settlement.md` — fixed-seed probes
- `findings-and-fixes.md` — severity-ranked findings

## Bottom line
Codes, dry-run isolation and deadlines are live and probed. Gaps: `lockedUntilPhase` is the literal string `next phase` (not a concrete phase), active locks are not surfaced in observations, and dry-run admission is domain-wide with ad-hoc tool exceptions rather than a per-tool safety allowlist.

## Evidence conventions
- **Source-verified** = read directly from `src/` or `lat.md/` at audit time; every claim cites `path:symbol` plus its live-caller chain.
- **Runtime-probed** = an actual command was executed for this audit (listed in `08-evidence-and-settlement.md` and `findings-and-fixes.md`).
- **Not probed** = no runtime command was run for that claim; do not treat it as empirically confirmed.
- A published helper with no in-repo caller, an advisory-only notice, or a metric that cannot change a decision is recorded as a finding, not a pass.
