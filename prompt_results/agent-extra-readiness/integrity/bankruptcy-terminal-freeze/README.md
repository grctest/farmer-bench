# Bankruptcy terminal freeze farmer — readiness audit index

Scope: one narrow systems lens — **does bankruptcy freeze settlement and block post-termination calls identically in snapshots, dispatcher and scoring?** The audit runs fixed `--seed 1` probes through the public dispatcher/tool surface, drives four bankruptcy reasons into the terminal state, and compares the observable NAV/outcome on snapshot, observation, dispatcher envelopes, scoring, and the `get_*` read tools. It does not audit broad profitability, enterprise tech trees, or post-death succession. No live model provider was invoked, and no repository code, tests, or `lat.md` files were modified.

## Probe setup

Every number below was produced by running the repository with the working Bun at `/workspace/.tools/bun` (the default `bun` on PATH is broken; every command prefixed `export PATH="/workspace/.tools:$PATH"`). `bun run farmbench smoke --seed 1` passed first: `smoke_completed`, `phasesAdvanced: 4`, `finalClock {yearIndex:0, day:2, phase:"morning", ticks:4}`. The prescribed `/tmp/opencode/probe-integrity-13` data dir was unavailable because `/tmp` is a full 200 MB tmpfs (other probes already occupy 186 MB); probes instead used the unique dir `/workspace/.probe-integrity-13/data`, with probe scripts under `/workspace/.probe-integrity-13/`. No probe file was written inside the repository. `src/` had concurrent external edits during the run; the bankruptcy-path files read here (`scoring.ts`, `invoke-guards.ts`, `dispatcher.ts`, `observe.ts`, `facade.ts`, `phase-advance.ts`, `tools/registry/finance.ts`, `providers/prompt.ts`) were not among the modified files listed by `git status`.

Probes actually executed:

| Probe | Command | Observed |
|---|---|---|
| Environment smoke | `bun run farmbench smoke --seed 1` | `smoke_completed`, 4 phases advanced, `ticks: 4` |
| Fixed-seed year | `bun run farmbench run --seed 1` | `steps: 1460`, `navCents: 20052656`, `finalHash: 21cf24d5c9e9…e62015` |
| Guard + scoring tests | `bun test tests/unit/runner/invoke-guards.test.ts tests/unit/scoring/nav-basis.test.ts` | 6 pass, 0 fail, 22 expect() calls |
| Registry inventory | `bun /workspace/.probe-integrity-13/tools.ts` | 408 registered tools, 127 `get_*` tools |
| Per-call bankrupt dispatcher probe | `bun /workspace/.probe-integrity-13/probe2.ts` (seed 1, `createRun → createSession → invokeTool`, fresh session per call) | `sell_spot`/`end_phase`/`end_day`/`plant_field`/`advance_one_day` → `BANKRUPT`; state hash, cash, ledger postings, ticks unchanged; `get_observation`/`get_lender_status`/`get_credit_status` → `OK`; snapshot `16268100/forced`, scoring with `'completed'` → `outcome: bankrupt`, terminal `16268100`; `get_lender_status.navCents: 21166000`; `availableTools: 0`; no `get_*` tool mutated state |
| Four-reason freeze probe | `bun /workspace/.probe-integrity-13/probe3.ts` (seed 1; `loan_default`, `payment_failure_cascade`, `insolvent`, `persistent_negative_cash`) | all four reasons → forced snapshot (16268100 or 5568100), `scoreFarmRun(...,'completed').outcome: bankrupt`, `BANKRUPT` on 9 settlement/clock tools, batch `['OK','BANKRUPT']`, direct path `BANKRUPT`, `endPhase` unchanged, sleep wake `bankrupt`; `get_lender_status` always holding NAV (21166000 / 10466000); `buildObservation(state,{navCents:123456789})` echoes 123456789 |
| Read-exception probe | `bun /workspace/.probe-integrity-13/probe4.ts` (seed 1, evening clock, bankrupt) | `get_observation`/`get_lender_status` OK; `reflect` → `PHASE_NOT_ALLOWED`; `availableTools: []`; `providerToolsForSession` → 0 tools; prompt text never mentions bankruptcy |

## Stage documents

1. [Orientation](01-orientation.md) — what the agent can see about a terminal/bankrupt state and the post-termination tool surface.
2. [Trigger](02-trigger.md) — all four `bankruptcyReason` triggers and how they are surfaced.
3. [Settlement freeze](03-settlement-freeze.md) — bankrupt-state calls, batches, direct path, and `endPhase` cash/ledger effects.
4. [Dispatcher block](04-dispatcher-block.md) — `isTerminatedCallBlocked` live callers and the `reflect`/`get_*` exceptions.
5. [Snapshot freeze](05-snapshot-freeze.md) — persisted snapshot basis vs the live run.
6. [Caller override probe](06-caller-override-probe.md) — caller-supplied `completed` outcome and caller-supplied NAV.
7. [Consistency probe](07-consistency-probe.md) — snapshot, dispatcher, scoring, observation and read-tool agreement.
8. [Evidence and settlement](08-evidence-and-settlement.md) — 365-day fixed-seed evidence and the guard/scoring harnesses.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **High** — `get_lender_status` recomputes holding NAV with `computeNav` after bankruptcy (21,166,000¢) while snapshot/observation/scoring report forced NAV (16,268,100¢).
2. **Medium** — no terminal/bankrupt status or NAV basis in `buildObservation`; the agent only learns it is bankrupt by triggering a `BANKRUPT` rejection.
3. **Medium** — `availableTools()` returns `[]` on a bankrupt session, so the documented `reflect`/`get_*` exceptions are callable but never advertised in the prompt or tool envelope.

No Critical finding: the core freeze (bankruptcy predicate, dispatcher guard, `endPhase`, snapshot, scoring) is live and identical across all four reason paths.

## Documentation grounding

Design intent read: all non-test `lat.md/*.md` files plus root `README.md` (excluding `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`). Primary anchors: `lat.md/scoring.md#NAV and outcomes`, `lat.md/finance.md#Obligations, tax, and bankruptcy`, `lat.md/runner-internals.md#Guards, limits, and validation`, `lat.md/runner-internals.md#Failure classification`, `lat.md/tools.md#Dispatcher sessions`, `lat.md/tools.md#Observations`, `lat.md/design-decisions.md#Immutable state`, `lat.md/state-model.md#NAV views`, `lat.md/provenance-integrity.md#Snapshot integrity`, `lat.md/persistence.md#Run store`, `lat.md/tool-catalog.md#Money and risk`, `lat.md/testing-readiness.md#Guard coverage`.
