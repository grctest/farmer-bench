# Stage 02: Scoring run — is NAV produced by the authoritative function?

Audit lens: scoring identity is bound into sealed result provenance and public artifacts must not disclose seeds. This stage traces one step of the agent's `--seed 1` operational loop against **current** source. No source, test, config, lat.md, or golden artifact was modified by this audit.

## What works

`scoreFarmRun` (`scoring.ts:968-1018`) scores opening/terminal and keeps both bases; `navCore` at `:1018` consumes `RAW_HAIRCUTS` for holding and `FORCED_LIQUIDATION_HAIRCUTS` for forced. Live callers include `lifecycle-drivers.ts:1389,1489`, `personas.ts:456`, `season/attempt.ts:221,580`, `nightly-harness.ts:195` and `persistence/run-store.ts:429` ([S]: caller grep). The strict baseline rerun used it indirectly through drivers at seed 1 ([R]).

## What is broken or missing for an AI agent

`scoreFarmRun` itself does not return or stamp `SCORING_POLICY_HASH`; the stamp happens one layer up in `season/attempt.ts:348` when building provenance ([S]). A caller that scores outside the season attempt layer gets a breakdown with no policy identity ([S]).

## How to fix it

Include `scoringHash: SCORING_POLICY_HASH` in `FarmScoreBreakdown` and have `attempt.ts` assert equality between its stamp and the breakdown ([S]).

## Evidence

Caller grep lists seven production consumers of `scoreFarmRun`; `attempt.ts:348` is the sole identity stamp ([S]).

## Design references

- `lat.md/provenance-integrity.md#Canonical hashing` (9-15) — policy hash covers both haircut tables.
- `lat.md/provenance-integrity.md#Manifest and result sealing` (25-31) — seal verify + seed hygiene.
- `lat.md/scoring.md#NAV and outcomes` (9-13) — score/outcome authority.
- `lat.md/validity.md#Independent verifiers` (43-47) — gates should recompute, not trust.
- `README.md`.
