# Catalog-reference-ban farmer — readiness audit index

Scope: one narrow systems lens — **does stored farm state hold copied catalog ids, never live catalog objects, and is that ban live, observable and enforced?** The audit adopts a fixed `--seed 1` persona that builds a season through the public dispatcher, edits a catalog register between sessions, and checks whether a stored run's state and behavior stay decoupled. It does not audit broad profitability, family life, succession, or unrelated tech trees (prompt §5).

Research + docs only: no source, test, `lat.md/`, or other code was modified, and nothing was committed.

## Probe setup

All observed results below came from actual commands/probes. Environment used for every probe:

```sh
export PATH="/workspace/.tools:$PATH"
export FARMBENCH_DATA_DIR=/tmp/opencode/probe-integrity-09
```

Bun is the working `/workspace/.tools/bun` (v1.4.4); the default `bun` in PATH is broken. The workspace's `/tmp` mount filled during the audit, so the longer follow-up probe scripts were written to scratch space outside the repo (`/workspace/.probe-09/`); they import the live `/workspace/farmer-bench/src/...` modules by absolute path and were never added to the repository. No live model provider was invoked; all probes are deterministic `createRun → createSession → invokeTool / endPhase` sequences.

| Probe | Command | Observed result |
|---|---|---|
| Environment smoke | `bun run farmbench smoke --seed 1` | `smoke_completed`, 4 phases advanced, final clock `day 2 / morning` |
| Catalog hash | `bun run farmbench catalog check` | `catalogHash: 22b2ffe4c777756b86348f4045a6e412b800cbe86c6566600582fe1c30c9c7cb`; 15 crops, 61 products |
| Fixed-seed no-op year | `bun run farmbench run --seed 1` | `steps: 1460`, `finalHash: 284b2217…`, `navCents: 24825861` |
| Main seed-1 probe | `bun /tmp/opencode/probe-integrity-09/probe.ts` | hash stable across fresh loads and key reorder; `sharedCatalogRefs` grows 0 (t0) → 1 (t365) → 3 (t1460); 1460/1460 phases advanced; final clock `yearIndex 1, day 1` |
| Leak-path probe | `bun /workspace/.probe-09/probe2.ts` | alias `state.events[0].affectedSystems === catalog.events.events[23].affected_systems`; at t1460 three aliases (`events[23]`, `events[7]`, `events[2]`) |
| Silent-mutation probe | `bun /workspace/.probe-09/probe3.ts` | editing the catalog array in place injected `__CATALOG_EDIT_INJECTED__` into stored state with no tool call; guard would throw `TypeError: farm state embeds 1 catalog object reference(s)` but is never called; JSON snapshot captured the injected value |
| Hash-cache probe | `bun /workspace/.probe-09/probe4.ts` | cached `stateHash` stayed `b28cddf2…` after the edit while fresh `canonicalHash` became `3c418b2a…` |
| Orientation/plant probe | `bun /workspace/.probe-09/probe5.ts` | `plant_field` → `OK`; state stand `cropId: 'corn'`, observation `field.crop.id: 'corn'`, no catalog definition name in observation; 0 shared refs at plant |
| Observability probe | `bun /workspace/.probe-09/probe6.ts` | injected marker present in `state.events[0]` after catalog edit, absent from current observation/notices |

## Stage documents

1. [Orientation](01-orientation.md) — what the agent sees: stored ids vs catalog definitions, and no catalog version.
2. [Catalog load](02-catalog-load.md) — `hashCatalogBundle` stable identity and where that hash is (and is not) bound to state.
3. [State population](03-state-population.md) — opening and tool-driven state store ids/scalars, but the event system writes one catalog array by reference.
4. [Guard invocation](04-guard-invocation.md) — `assertNoCatalogReferences` has zero production callers.
5. [Mutation probe](05-mutation-probe.md) — a catalog edit silently mutates stored run state through the alias.
6. [Serialization](06-serialization.md) — JSON/reparse breaks the alias but persists the mutated value; the only hash-match gate has no production caller.
7. [Long-season check](07-long-season-check.md) — a 1460-phase seed-1 run grows the leak and never triggers the guard.
8. [Evidence and settlement](08-evidence-and-settlement.md) — observable evidence, hash staleness, and settlement of the generation-0 reference year.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Critical** — `src/farmbench/engine/events.ts#createEventSystem:137` stores `definition.affected_systems` (a live catalog array) into `state.events[i].affectedSystems`; a catalog edit mutates stored runs (probe-confirmed).
2. **Critical** — `src/farmbench/engine/state/catalog-reference.ts#assertNoCatalogReferences:45` has no production caller, so the ban is advisory at best.
3. **High** — the only catalog-hash match gate, `restoreRun` (`facade.ts:195`), is never called in production; persisted reads (`parsePersistedState`, `run-store.readLatestSnapshot`) never compare the catalog.

## Documentation grounding

Design intent read: every non-test `lat.md/*.md` file plus root `README.md` (excluded: `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`). Primary anchors:

- `lat.md/state-seams.md#Catalog references` — the ban and the three named helpers.
- `lat.md/catalog-domains.md#Registers and realism data` — catalog registers and `SOURCE_REGISTER`.
- `lat.md/state-model.md#Core and extensions`, `#Canonical envelopes` — serialization/reload contract.
- `lat.md/catalog.md#Catalog bundle`, `#Catalog cache` — hashed bundle identity.
- `lat.md/simulation.md#Farm state and invariants`, `#Phase clock` — tick order and commit.
- `lat.md/persistence-formats.md#Persisted JSON`, `lat.md/persistence.md#Run store`, `#Manifests and archives` — reload and hash verification.
- `lat.md/tools.md#Observations`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/engine-support.md#Advisories and evidence` — agent-facing surface.
