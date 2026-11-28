# Stage 06: Trust probe — favorable figures with no rerun artifact

Audit lens: baseline recomputation is live, observable and correct (supplied NAV/hash are claims to verify, not truth). This stage traces one step of the agent's `--seed 1` operational loop against **current** source. No source, test, config, lat.md, or golden artifact was modified by this audit.

## What works

`evaluateRecomputedBaselineReleaseGate` never reads supplied NAV/hash as authority: it discards them after comparison and rebuilds `survivalistNavBySeed` from measured values before beatability ([S]). A fabricated row fails closed with measured numbers in the failure string ([R]).

## What is broken or missing for an AI agent

The public tool surface offers no way to submit a baseline artifact for verification — `verify-bundle`/`verify-run` verify archives and result records, not `--baseline` evidence; the gate is reachable only from `scripts/validity-gates.ts` and `scripts/baseline-emit.ts` ([S]). An agent using tools alone cannot run this trust probe itself.

## How to fix it

Expose `parseBaselineGateInput` + `evaluateRecomputedBaselineReleaseGate` as a read-only registered tool `verify_baseline_evidence`, and add a `--baseline` option to the `farmbench` CLI verify command ([S]).

## Evidence

Direct fabricated-input probe → `pass:false` with recomputed values ([R]). Caller grep shows zero tool/dispatcher routes to the strict gate ([S]).

## Design references

- `lat.md/validity-evidence.md#Baselines` (lines 7-11) — named helpers and committed-seed recompute contract.
- `lat.md/validity.md#Publication gates` (7-11) — fail-closed V1-V9/V10 release decision.
- `lat.md/provenance-integrity.md#Canonical hashing` (9-15) — canonical SHA-256 identity.
- `lat.md/scoring.md#NAV and outcomes` (9-13) — score/outcome authority.
- `README.md` — repository overview and tool surface.
