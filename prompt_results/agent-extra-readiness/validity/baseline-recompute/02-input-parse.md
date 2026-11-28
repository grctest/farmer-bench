# Stage 02: Input parse — NAV/hash as claims

Audit lens: baseline recomputation is live, observable and correct (supplied NAV/hash are claims to verify, not truth). This stage traces one step of the agent's `--seed 1` operational loop against **current** source. No source, test, config, lat.md, or golden artifact was modified by this audit.

## What works

`parseBaselineGateInput` (`baselines.ts:147-203`) requires a `baselines` array and a `survivalistNavBySeed` object, rejects non-objects, non-string seeds, non-finite NAVs and bad driver ids; it returns plain parsed values with no trust annotation ([S]). `evaluateRecomputedBaselineReleaseGate` (`baselines.ts:245-286`) re-runs every row and compares `measured.navCents`/`measured.finalHash` against supplied values, emitting `evidence mismatch (...; recomputed nav=… hash=…)` ([S]).

## What is broken or missing for an AI agent

The parser accepts any non-empty `seed` and any non-empty `finalHash` string; there is no committed manifest check, no `days` field (a hidden `options.days ?? 365` default at `:252`) and no engine-version or ruleset binding ([S]). Supplied `outcome` is parsed (`:186`) but never compared to `measured.outcome` ([S]).

## How to fix it

Validate seed/driver/days against a committed manifest during parsing, carry an explicit `claim` wrapper for NAV/hash/outcome, and add `measured.outcome !== baseline.outcome` to the mismatch condition with three dimension-specific failure strings ([S]).

## Evidence

Fabricated-input probe: `navCents=99999999999`, `finalHash='made-up'` → `pass:false`, failure names recomputed `12083605` / `26d5020f…` ([R], fresh `bun -e` call). Claim-vs-authority behavior confirmed.

## Design references

- `lat.md/validity-evidence.md#Baselines` (lines 7-11) — named helpers and committed-seed recompute contract.
- `lat.md/validity.md#Publication gates` (7-11) — fail-closed V1-V9/V10 release decision.
- `lat.md/provenance-integrity.md#Canonical hashing` (9-15) — canonical SHA-256 identity.
- `lat.md/scoring.md#NAV and outcomes` (9-13) — score/outcome authority.
- `README.md` — repository overview and tool surface.
