# Stage 5 — Drift check

Trace exactly which recorded fields are compared and confirm no profitability floor is enforced on the reference year.

## What works

`check-reference-year.ts:74-95` compares `finalHash`, `profitable`, `outcome` and all four numeric fields; `:107-120` also checks that README.md and `lat.md/validity-evidence.md` contain the recomputed profit figures; `:195-218` recomputes 120 lens counterfactuals. The only floor is `PUBLISHED_PROFITABILITY_FLOOR_CENTS=1` (`:21`), applied to the *consistency* of the `profitable` flag (`:48-63`), not a requirement that the reference year be profitable.

## What is broken or missing for an AI agent

[runtime-probed] the check failed on numeric drift (seed 2) and prose drift, proving numeric fields are genuinely compared. `bun run check` includes `reference:check` (`package.json:15`), but `runReleaseWorkflow` does not (`release.ts:94-119`).

## How to fix it

Add `reference:check` to `RELEASE_COMMANDS` (or a V5 evidence producer) so drift blocks staged publication, not just the aggregate `check` script.

## Evidence

[runtime-probed] check output. [source-verified] `package.json:15`; `release.ts:94-119`.
