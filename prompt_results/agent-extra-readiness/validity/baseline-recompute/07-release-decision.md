# Stage 07: Release decision — does the gate reach a publish decision?

Audit lens: baseline recomputation is live, observable and correct (supplied NAV/hash are claims to verify, not truth). This stage traces one step of the agent's `--seed 1` operational loop against **current** source. No source, test, config, lat.md, or golden artifact was modified by this audit.

## What works

`scripts/release.ts#RELEASE_COMMANDS` (`:94-119`) includes a `validity-gates -- --self-check --baseline committed` step; `runSelfCheck` computes `baselineGate` and folds `baselineGate.pass` into `pass` (`:309-327`), so a failing baseline gate returns exit 1 and `runReleaseWorkflow` stops at that step ([S]). `--collect` likewise returns 1 on a failing baseline gate (`:603`) ([S]).

## What is broken or missing for an AI agent

Self-check's `pass` field does **not** include `release.publishable`: `bun run validity:gates -- --self-check` (no baseline) exits **0** while `release.publishable:false` and V1,V2,V3,V4,V5,V8 are missing ([R], `selfcheck-nobase.json`). The release path is saved from that hole only by always passing `--baseline committed`, which currently fails for the beatability reason — so the release seam never demonstrates a clean pass ([S]/[R]).

## How to fix it

Include `release.publishable` in `runSelfCheck.pass`, or split the output into `harnessPass` and `publicationReady` with the CLI exit reflecting the latter. Then supply externally-derived V1-V5/V8 evidence or switch the release step to a fully evidenced `--collect` invocation ([S]).

## Evidence

`selfcheck-nobase.json`: `pass:true`, `release.publishable:false`, `missing:[V1..V5,V8]` ([R]). `selfcheck.json` with baseline: exit 1, `baselineGate.pass:false` ([R]).

## Design references

- `lat.md/validity-evidence.md#Baselines` (lines 7-11) — named helpers and committed-seed recompute contract.
- `lat.md/validity.md#Publication gates` (7-11) — fail-closed V1-V9/V10 release decision.
- `lat.md/provenance-integrity.md#Canonical hashing` (9-15) — canonical SHA-256 identity.
- `lat.md/scoring.md#NAV and outcomes` (9-13) — score/outcome authority.
- `README.md` — repository overview and tool surface.
