# Stage 08: Evidence and settlement — observable effect

Audit lens: baseline recomputation is live, observable and correct (supplied NAV/hash are claims to verify, not truth). This stage traces one step of the agent's `--seed 1` operational loop against **current** source. No source, test, config, lat.md, or golden artifact was modified by this audit.

## What works

The strict gate returns a typed `BaselineReleaseGate` with `baselineIds`, `pass` and per-row `failures`; both script paths print it and use it for the exit code ([S]). The recompute is deterministic across reruns ([R]).

## What is broken or missing for an AI agent

No content-addressed baseline evidence artifact is committed (`docs/reference/committed-baselines.json` absent), and `dist/release.json` stores only `{name, exitCode}` per step (`scripts/release.ts:236-239`), so an operator cannot see the recomputed numbers or the gate failure from the release artifact ([A]/[S]). The emitter exists but is not wired into `check` or `RELEASE_COMMANDS` ([S]).

## How to fix it

Emit a hashed baseline artifact and persist `baselineGate` (ids, failures, recomputed nav/hash, engineVersion) into `dist/release.json`; add a drift check to the aggregate `check` script ([S]).

## Evidence

Directory read: no committed baseline artifact ([A]). `writeReleaseJson` source contains only name/exitCode ([S]). Runtime exit codes corroborate ([R]).

## Design references

- `lat.md/validity-evidence.md#Baselines` (lines 7-11) — named helpers and committed-seed recompute contract.
- `lat.md/validity.md#Publication gates` (7-11) — fail-closed V1-V9/V10 release decision.
- `lat.md/provenance-integrity.md#Canonical hashing` (9-15) — canonical SHA-256 identity.
- `lat.md/scoring.md#NAV and outcomes` (9-13) — score/outcome authority.
- `README.md` — repository overview and tool surface.
