# Stage 7 — Probe

The intended comparison — a default run with and without a successful appeal, checking whether any cash or reputation is restored — could not be executed. One fixed-seed probe was attempted exactly once and its real outcome is recorded below; no result was fabricated.

## What works

- The probe command is a supported, deterministic entry point: `README.md:43-45` documents `bun run farmbench run --driver scripted_farm_year --seed 1`, and `docs/reference/scripted-year-baseline.json:4-13` confirms the `scripted_farm_year` driver with seeds 1/2/3 and a 365-day horizon.
- The available runtime exists: `/workspace/.tools/bun` (executable, 107 MB) and `node_modules/.bin/bun` (symlink to `bun/bin/bun.exe`) are present; no `bun` is on `PATH`, so the explicit binary path was used.

## What is broken or missing for an AI agent

- **F-09 — the one attempted probe did not complete.** Command: `cd /workspace/farmer-bench && timeout 60 /workspace/.tools/bun run farmbench run --driver scripted_farm_year --seed 1`. Verbatim output: `$ bun src/farmbench/cli.ts run --driver scripted_farm_year --seed "1"`, then `{"timestamp":"2026-11-22T13:44:55.244Z","level":"info","message":"run started","tool":"scripted_farm_year"}`, then `Canonical JSON does not allow values of type undefined` and `error: script "farmbench" exited with code 1`. No dispatcher result, no NAV and no per-tool trace were captured.
- The brief predicted a different failure (`EIO reading ".../src/farmbench/core/rng.ts"` and intermittent 9p `Input/output error`). The observed failure is a canonical-serialization error, not EIO. The discrepancy is recorded rather than reconciled: either way, no fixed-seed runtime evidence was obtainable in this environment.
- Even with a working probe, the scripted driver cannot answer the persona's question: `src/farmbench/runner/scripted.ts` contains no `sign_marketing_contract`, `appeal_contract_default`, `settleDueForwardContracts` or deferred-pay calls, so it cannot produce a default-versus-appeal contrast. [[lat.md/agent-readiness#Sales and valuation prompts]]
- Source analysis substitutes for the probe: the appeal only edits `blacklistedBuyers`, `counterpartyStanding` and the fee ledger (`market-channels.ts:92-167`); it never credits the haircut or restores `state.reputation`. Therefore no cash or reputation is restored by a granted appeal, independent of seed.

## How to fix

1. Diagnose the `Canonical JSON does not allow values of type undefined` failure in the scripted driver (likely an optional field serialized without omission) so fixed-seed probes can run; then re-run this audit's probe and record the real result.
2. Add a dedicated `contract_default_appeal` lifecycle driver/scenario that signs a deferred-pay contract, forces a default, observes the haircut/blacklist, appeals, and publishes the before/after cash, receivables, NAV and buyer-score rows for seeds 1/2/3.
3. Only after such an artifact exists, assert that a cleared appeal changes exactly the state the docs promise.

## Evidence

Probe transcript recorded verbatim above; `README.md:43-45`; `docs/reference/scripted-year-baseline.json:4-13`; `src/farmbench/runner/scripted.ts` (no contract/appeal tool calls); `market-channels.ts:92-167`. [[lat.md/validity-evidence#Baselines]]. This is an Info/Low finding about runtime unreproducibility, not a fabricated product result.
