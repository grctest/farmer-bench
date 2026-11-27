# Fail-fast invariant farmer — readiness audit index

Scope: one narrow systems lens — **does every mutation boundary funnel through the fail-fast invariant hub, and is that funnel live, observable and fail-closed?** The audit adopts a `--seed 1` tool-calling farmer, drives a full 365-day season through the public dispatcher, instruments the hub with call counters, and traces each boundary (tool commit, Night tick, canonical envelope, persisted read, delegated validators) from the published contract to a live caller and an observable effect. It excludes farmer home life, succession, and unrelated tech trees.

## Probe setup

All reported results were produced by running the repository through its public surface with the working Bun (`/workspace/.tools/bun`, v1.4.4) and `FARMBENCH_DATA_DIR=/workspace/integrity-probe-01/data`. Hub invocation counting used `bun:test`'s `mock.module` to wrap `assertStateInvariants`, `assertDomainCapabilities` and `assertAdvancedSystemsState` with call counters that delegate to the real implementation; no repository source was edited. Key source-file SHA-256 hashes were unchanged before and after the probes (`invariants.ts c9b2e60b…`, `dispatcher.ts 962b7b18…`, `canonical.ts 8f4a78b0…`, `facade.ts 222874e1…`), so no transient external edit affected the results. A stack-capturing variant of the counter probe crashed Bun 1.4.4 (`panic: abort() called`) and was discarded; none of its output is used.

Probes actually executed:

| Probe | Command / instrumented script | Observed |
|---|---|---|
| Environment | `bun run farmbench smoke --seed 1` | `smoke_completed`, 4 phases advanced, final clock `{yearIndex:0,day:2,phase:'morning',ticks:4}` |
| Hub-counter loop | `bun /workspace/integrity-probe-01/probe-loop.ts` | `createRun` → 2 hub calls; 7 tool calls → +1 total (only an incidental handler path); full year 1460 ticks, 1458 transitions, **2560 hub calls**, 366 domain-capability calls, 2560 delegated-advanced calls; `validateAlways` 8 ticks → 27 hub calls |
| Boundary probe | `bun /workspace/integrity-probe-01/probe-boundaries.ts` | raw state rejected by `parseCanonicalEnvelope`; `stateHash` ≠ enveloped hash; hash-valid domain-invalid snapshot accepted by `parseSnapshotRow` but rejected by `restoreRun`; invalid state committed `ok` by a tool, then thrown at first tick |
| No-op year | `bun run farmbench run --seed 1` | exit 0, 1460 steps, `navCents: 20052656`, `finalHash: 21cf24d5…` |
| Scripted year | `bun run farmbench run --seed 1 --driver scripted_farm_year` | **exit 1**, `Canonical JSON does not allow values of type undefined` |
| CLI surface | `bun run farmbench --help` | no invariant/validation/gate command; `verify-run <dir>` is the only integrity command |
| Caller traces | `grep -rn` over `src/farmbench` | 10 `assertStateInvariants` call sites; 6 of 108 tool files use `applyEffects`; 0 production callers of `parseCanonicalEnvelope`/`restoreRun`; 42 delegated validators all reached by the hub |

Instrumented probe outputs: `/workspace/integrity-probe-01/probe-loop.out.json` and `/workspace/integrity-probe-01/probe-boundaries.out.json` (outside the repository).

## Stage documents

1. [Orientation](01-orientation.md) — what an agent can see about the hub and enabling tools before it mutates.
2. [Tool commit boundary](02-tool-commit-boundary.md) — whether dispatcher tool commits invoke the hub.
3. [Night tick boundary](03-night-tick-boundary.md) — the multi-phase settlement and where its checks actually run.
4. [Canonical envelope construction](04-canonical-envelope-construction.md) — `toCanonical` / `parseCanonicalEnvelope` at commit and read.
5. [Persisted read boundary](05-persisted-read-boundary.md) — whether a reloaded snapshot is checked before action.
6. [Delegated validators](06-delegated-validators.md) — the 42 domain validators and their invocation coverage.
7. [Fail-fast enforcement](07-fail-fast-enforcement.md) — abort vs notice vs uncaught throw on a violated invariant.
8. [Evidence and settlement](08-evidence-and-settlement.md) — what a fixed-seed 365-day year proves about the hub.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **High** — `dispatcher.ts#invokeToolCore:1308` commits handler state with no hub call; only 6/108 tool files route through `applyEffects`, so tool commits are not gated at the boundary.
2. **High** — `persisted-json.ts#parsePersistedState:76` / `snapshot-storage.ts#parseSnapshotRow:242` accept a hash-valid but domain-invalid state; the validating reader `facade.ts#restoreRun:195` has no production caller.
3. **High** — canonical envelope helpers have no commit/read caller: `stateHash` hashes raw state, so `parseCanonicalEnvelope` never validates reloaded state.

## Documentation grounding

Design intent read: all non-test `lat.md/*.md` files plus root `README.md`. Primary anchors: `lat.md/invariants.md#Invariant hub`, `lat.md/state-model.md#Canonical envelopes`, `lat.md/error-model.md#Validation boundaries`, `lat.md/engine-support.md#Effects and commands`, `lat.md/simulation.md#Tick ordering` and `#Farm state and invariants`, `lat.md/tools.md#Dispatcher sessions`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/cli-and-operations.md#Verification depth`, `lat.md/persistence-formats.md#Persisted JSON`, `lat.md/design-decisions.md#Immutable state`.
