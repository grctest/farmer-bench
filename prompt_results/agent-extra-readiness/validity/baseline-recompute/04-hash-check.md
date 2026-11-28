# Stage 04: Hash check — mismatch detection

Audit lens: baseline recomputation is live, observable and correct (supplied NAV/hash are claims to verify, not truth). This stage traces one step of the agent's `--seed 1` operational loop against **current** source. No source, test, config, lat.md, or golden artifact was modified by this audit.

## What works

The strict gate compares `measured.finalHash !== baseline.finalHash` alongside the NAV comparison and appends a single dimension-combined `evidence mismatch` failure (`:265-272`) ([S]). `finalHash` is produced by the deterministic driver, not supplied by the caller ([S]).

## What is broken or missing for an AI agent

Hash and NAV mismatches share one failure string, so an operator cannot tell which dimension drifted; `outcome` drift is not checked at all ([S]). The non-strict `evaluateBaselineReleaseGate` (`:210-237`) still reads supplied NAVs directly — it is now only called internally by the strict gate with verified values and is no longer exported through the public facet ([S]: `public/ops-validity.ts` exports only the sentinel, parser and strict gate).

## How to fix it

Split the comparison into `nav mismatch`, `hash mismatch` and `outcome mismatch` failures; keep `evaluateBaselineReleaseGate` module-private behind a verified-token type so a future caller cannot bypass recompute ([S]).

## Evidence

Fabricated-hash probe: strict gate rejected `finalHash:'made-up'` and printed the recomputed hash in the failure ([R]). Committed hash values match recompute ([R]).

## Design references

- `lat.md/validity-evidence.md#Baselines` (lines 7-11) — named helpers and committed-seed recompute contract.
- `lat.md/validity.md#Publication gates` (7-11) — fail-closed V1-V9/V10 release decision.
- `lat.md/provenance-integrity.md#Canonical hashing` (9-15) — canonical SHA-256 identity.
- `lat.md/scoring.md#NAV and outcomes` (9-13) — score/outcome authority.
- `README.md` — repository overview and tool surface.
