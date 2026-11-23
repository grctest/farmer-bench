# Fidelity-level farmer — readiness audit index

Scope: one narrow systems lens — **do `full`/`noisy`/`delayed`/`missing` fidelity levels change only what the model sees, while the underlying state and settlement stay identical?** The audit adopts a profit-seeking 365-day farmer, drives the public tool surface at `--seed 1` under all four levels, traces the two projection functions and their live callers, and checks the two suspected seams named in the prompt: delayed views leaking current-day/future records, and missing views desyncing counts. It does not audit broad farm profitability, provider adapters, retry telemetry, home life, or succession.

## Probe setup

All observed results below came from actual runs. The default `bun` is broken, so every command used `export PATH="/workspace/.tools:$PATH"`. Every run used a unique `export FARMBENCH_DATA_DIR=/tmp/opencode/probe-observability-10`. No live model provider was invoked. Probe scripts live outside the repo under `/tmp/opencode/probe-observability-10/`; no `src/`, `tests/`, `lat.md/`, or git index was modified by this audit.

| Probe | Command | Observed |
|---|---|---|
| Environment smoke | `bun run farmbench smoke --seed 1` | `phasesAdvanced: 4`, `finalClock.ticks: 4`, `stateHash e4f7b0d0…` |
| Tool exposure / view app / count probes | `bun /tmp/opencode/probe-observability-10/fidelity-main.ts` | `get_observation` registered, readOnly, `ok:true` at all four levels; `full` equals raw `buildObservation` exactly; `missing` fields `1→0` but `fieldCount 1→1` |
| Delayed + noisy deep probe | `bun /tmp/opencode/probe-observability-10/fidelity-counts.ts` | delayed notices `3→1` but `noticeCount 3→3` (desync); `applyAgentObservability` kept a future notice and current-day posting/event; noisy injected a synthetic alert at ticks 3, 5, 9 of 0–11 |
| CLI no-op fidelity sweep | `bun run farmbench run --seed 1 --observability <full|noisy|delayed|missing>` | all exit 0, `navCents 19359296` everywhere; `finalHash` `7d1a84cec8…` / `d2dd180ad5…` / `954bd333fb…` / `feb09cf595…` |
| Session-only fidelity | `fidelity-main.ts` §G | identical `stateHash 586620acd6…`, `nav 21134000`, identical call codes at all four levels |
| 365-day scripted settlement | `fidelity-main.ts` §H (`runScriptedFarmYears('1',1,'dispatcher',…)`) | identical `finalHash b5ec822f7f…`, `nav 21374167`, `profit 240167`, `soldLots 1` at all four levels |
| Prompt / helper probe | `fidelity-main.ts` §I | 427 tools, only `get_observation` is fidelity-related; full prompt omits the level label, noisy prompt includes it; `observabilityReportKey({level:'noisy',seed:'1'}) = noisy:1` but has no production caller |

## Stage documents

1. [Tool exposure](01-tool-exposure.md) — is `observe` registered, routed, and callable from a fixed-seed run?
2. [View application](02-view-application.md) — live callers and exact rewrites of `applyObservability` / `applyAgentObservability`.
3. [Full fidelity](03-full-fidelity.md) — full view vs raw `buildObservation`.
4. [Noisy fidelity](04-noisy-fidelity.md) — values-only noise vs ids, counts, state, and synthetic alerts.
5. [Delayed fidelity](05-delayed-fidelity.md) — current-day/future record leakage and count desync.
6. [Missing fidelity](06-missing-fidelity.md) — removed records vs dependent counts.
7. [Action and settlement](07-action-and-settlement.md) — identical calls, state hashes, and 365-day settlement under every level.
8. [Evidence and settlement](08-evidence-and-settlement.md) — what the seed-1 year proves and what the manifests record.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Critical** — the CLI no-op path stamps fidelity labels into hashed `FarmState.runConfig`, so identical seed/actions yield four different `finalHash` values across levels while NAV stays identical.
2. **High** — `applyAgentObservability` delayed projection keeps future-dated records and current-day postings/events (their records carry `tick`, not `day`), violating "never surface a record dated later than the current day."
3. **High** — `applyObservability` leaves `noticeCount` stale under `delayed` and `fieldCount` stale under `missing`, so the view's declared counts contradict its own filtered arrays.

## Documentation grounding

Design intent read in section 1: all non-test `lat.md/*.md` files plus root `README.md` (excluding `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`). Primary anchors: `lat.md/providers.md#Fidelity and perturbation`, `lat.md/tools.md#Observations`, `lat.md/runner-internals.md#Session snapshots and perturbation`, `lat.md/catalog.md#Run configuration`, `lat.md/simulation#Phase clock`, `lat.md/state-model#Core and extensions`, `lat.md/design-decisions#Determinism first`, `lat.md/tool-domains#Schema fallbacks`, `lat.md/validity#Publication gates`, `lat.md/runner-scripts#Scripted farm driver`, `lat.md/validity-evidence#Baselines`.
