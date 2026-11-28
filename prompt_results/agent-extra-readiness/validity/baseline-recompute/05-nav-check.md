# Stage 05: NAV check — beatability and tolerance

Audit lens: baseline recomputation is live, observable and correct (supplied NAV/hash are claims to verify, not truth). This stage traces one step of the agent's `--seed 1` operational loop against **current** source. No source, test, config, lat.md, or golden artifact was modified by this audit.

## What works

The strict gate recomputes the survivalist heuristic for every seed and applies `HEURISTIC_NAV_TOLERANCE_CENTS = 1` between supplied and measured heuristic NAVs (`:319-325`), then runs `evaluateBaselineReleaseGate` on the *verified* numbers (`:274-279`) ([S]). This closes the old 'trust the supplied heuristic' seam ([R]: fabricated heuristic would be replaced by measured).

## What is broken or missing for an AI agent

`heuristicBeatsBaseline` uses a strict `>` (`:68`); with the current committed table the cash_out row fails, so the release signal exists but is red ([R]). Seeds present only in `survivalistNavBySeed` are recomputed but never compared to a baseline row (`:254`, `:302-326`) — an unmatched seed cannot fail the gate ([S]).

## How to fix it

Require a 1:1 mapping between baseline rows and heuristic seeds; treat an unmatched seed as a failure rather than silently carrying it. Reconcile the beatability contract with the emitted sentinel ([S]).

## Evidence

`selfcheck.json`: `baselineGate.failures` shows the single beatability failure; no `evidence mismatch` rows remain ([R]). Recompute probe confirms 15,075,711c survivalist vs 17,243,161c cash_out ([R]).

## Design references

- `lat.md/validity-evidence.md#Baselines` (lines 7-11) — named helpers and committed-seed recompute contract.
- `lat.md/validity.md#Publication gates` (7-11) — fail-closed V1-V9/V10 release decision.
- `lat.md/provenance-integrity.md#Canonical hashing` (9-15) — canonical SHA-256 identity.
- `lat.md/scoring.md#NAV and outcomes` (9-13) — score/outcome authority.
- `README.md` — repository overview and tool surface.
