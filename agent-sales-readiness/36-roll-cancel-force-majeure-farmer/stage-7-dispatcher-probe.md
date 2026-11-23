# Stage 7 — Dispatcher probe

The brief asks for one fixed-seed `--seed 1` dispatcher/driver probe that calls all three tools and confirms each mutates state or posts a payable. **One attempt was made and it did not produce a runtime result.** No probe outcome is fabricated; every finding in this folder is therefore source-verified plus committed-artifact evidence.

## What works

- The probe command itself is a documented, provider-free entry point: `bun run farmbench run --driver scripted_farm_year --seed 1` resolves to `bun src/farmbench/cli.ts run --driver scripted_farm_year --seed "1"`, and the run log line `{"level":"info","message":"run started","tool":"scripted_farm_year"}` confirms the CLI and driver entry point were reached. [[lat.md/cli-and-operations]] [[lat.md/simulation#Phase clock]]
- Three bun binaries are present or linked in the environment: `node_modules/.bin/bun` (→ `../bun/bin/bun.exe`, version 1.3.14) and `/workspace/.tools/bun`. The required Bun ≥ 1.3.14 from `README.md:16-18` is satisfied.

## What is broken or missing for an AI agent

- **F-08 — runtime probe unreproducible.** The single attempt `./node_modules/.bin/bun run farmbench run --driver scripted_farm_year --seed 1` printed the `run started` line, then `Canonical JSON does not allow values of type undefined`, and exited 1. The brief predicted a different failure (`EIO reading ".../src/farmbench/core/rng.ts"` and intermittent 9p `Input/output error`); the observed error is recorded verbatim rather than substituted. No NAV, per-tool trace, cash delta or contract state was emitted.
- The failure prevents the one check the brief most wants: an observed `--seed 1` sequence where `roll_forward_contract` debits the roll fee, `cancel_forward_contract` posts the buyback net, and `claim_force_majeure` denies without evidence and grants with it. Without it, the Force-majeure grant finding (F-01) rests on the caller trace (no `state.forceMajeure` writer) and the hand-injected grant test, not on a live dispatcher run.
- There is no committed scripted driver for this persona: `src/farmbench/runner/scripted.ts` never calls `sign_marketing_contract`, `roll_forward_contract`, `cancel_forward_contract` or `claim_force_majeure`, so even a healthy `scripted_farm_year` run would not exercise the loop (Stage 8).
- No live model provider was invoked, per the hard constraint. [[lat.md/agent-readiness#Sales and valuation prompts]]

## How to fix

- Diagnose the `undefined`-field canonical JSON serialization failure in the scripted driver path (a snapshot with an omitted optional seam such as `forceMajeure` or `marketSalePaths` is a likely source) and make canonicalisation skip/absent undefined values consistently; then re-run the fixed-seed probe. [[lat.md/simulation#Farm state and invariants]]
- Add a `roll_cancel_relief` driver (or extend `scripted_farm_year`) that signs a forward, rolls it, cancels a second, and files force-majeure claims without and with engine-produced evidence, publishing cash, ledger, contract status and NAV deltas for seeds 1/2/3.
- Commit the resulting artifact under `docs/reference/` and wire it into `scripts/check-reference-year.ts` so a future probe is reproducible rather than anecdotal. [[lat.md/validity-evidence#Baselines]]

## Evidence

Observed probe (verbatim): command `./node_modules/.bin/bun run farmbench run --driver scripted_farm_year --seed 1` → `$ bun src/farmbench/cli.ts run --driver scripted_farm_year --seed "1"` → `{"timestamp":"2026-11-22T13:57:56.150Z","level":"info","message":"run started","tool":"scripted_farm_year"}` → `Canonical JSON does not allow values of type undefined` → `error: script "farmbench" exited with code 1`. Binary check: `node_modules/.bin/bun --version` → `1.3.14`. No runtime state captured. Source-verified routing: `advanced-systems.ts:1715-1717`, `scripted.ts:15-16,116,826`.
