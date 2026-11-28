# Stage 01: Orientation — does the agent see the committed seed?

Audit lens: baseline recomputation is live, observable and correct (supplied NAV/hash are claims to verify, not truth). This stage traces one step of the agent's `--seed 1` operational loop against **current** source. No source, test, config, lat.md, or golden artifact was modified by this audit.

## What works

`COMMITTED_BASELINE_GATE_INPUT` (`src/farmbench/validity/baselines.ts:110-133`) publishes null:1 and cash_out:1 rows with `navCents`, `finalHash` and `outcome`, plus `survivalistNavBySeed['1']`. `lat.md/validity-evidence.md#Baselines` names the recompute path explicitly. A fixed-seed probe re-ran all three drivers: null:1 = 12,083,605c / `26d5020f…`, cash_out:1 = 17,243,161c / `ccf2fa4d…`, survivalist:1 = 15,075,711c — the committed sentinel values now match the engine exactly ([R], `probe.json` via `runLifecycleDriver`).

## What is broken or missing for an AI agent

The agent cannot *discover* the sentinel through its tool surface. `scripts/baseline-emit.ts:15-21` defaults its output to `docs/reference/committed-baselines.json`, but that artifact does not exist in the tree ([A]: file absent). `buildObservation` (`src/farmbench/engine/observe.ts`) and `input-schema-fallbacks.ts` contain no baseline/validity fields; the only baseline-ish tool is `get_human_baselines`, which is human-cohort data, not the committed operator baseline ([S]).

## How to fix it

Commit the emitter output at `docs/reference/committed-baselines.json`, add a `baseline:emit`/`baseline:check` package script, and expose a `baselines` block (driver, seed, navCents, finalHash, engineVersion, rulesHash) in `buildObservation` plus a read-only registered tool that returns the committed manifest ([S]).

## Evidence

Run-lifecycle probe: `null|cash_out|survivalist` at seed 1 / 365 days → 12,083,605 / 17,243,161 / 15,075,711 ([R]). Sentinel match confirmed; artifact absence confirmed by directory read ([A]).

## Design references

- `lat.md/validity-evidence.md#Baselines` (lines 7-11) — named helpers and committed-seed recompute contract.
- `lat.md/validity.md#Publication gates` (7-11) — fail-closed V1-V9/V10 release decision.
- `lat.md/provenance-integrity.md#Canonical hashing` (9-15) — canonical SHA-256 identity.
- `lat.md/scoring.md#NAV and outcomes` (9-13) — score/outcome authority.
- `README.md` — repository overview and tool surface.
