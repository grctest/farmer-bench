# Catalog reference ban farmer - agent-readiness audit

Lens: stored state holds copied ids, never live catalog objects. Persona: an AI agent plays a fixed-seed 365-day season through the tool surface, then simulates a catalog edit between sessions and asks whether its stored run can be reinterpreted.

**Verdict: READY-WITH-GAPS.** The invariant itself is live and well designed: state seams contain no catalog row types, the opening builder copies primitives, `assertNoCatalogReferences` runs at run creation, session boot, tool commits, phase boundaries and zone commits, and `endPhase` detaches catalog leaves before committing. No live catalog object reference was found in `FarmState`. The gaps are at the persistence/reopen edges: one scored CLI driver re-derives the catalog pin at persistence time (F1), detachment evidence does not survive a process restart (F2), the documented reload boundary `restoreRun` has no production caller (F3), and a run archive never stores the catalog it is pinned to (F4).

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Observation is a state-only projection; catalog ids are visible, catalog version is not. |
| 2 | Catalog load | [02-catalog-load.md](02-catalog-load.md) | `hashCatalogBundle` covers every bundle table plus provenance; identity is state-independent. |
| 3 | State population | [03-state-population.md](03-state-population.md) | Openers and tools copy ids/scalars; the only catalog leaves kept are detached EPD rows. |
| 4 | Guard invocation | [04-guard-invocation.md](04-guard-invocation.md) | Guard runs at every facade/dispatch boundary; reopen and detachment-proof gaps remain. |
| 5 | Mutation probe | [05-mutation-probe.md](05-mutation-probe.md) | Reopen paths refuse a changed catalog; `persistScoredRun` can silently rebind the pin. |
| 6 | Serialization | [06-serialization.md](06-serialization.md) | Canonical JSON is strict and hash-checked; it proves values, not alias-freedom. |
| 7 | Long-season check | [07-long-season-check.md](07-long-season-check.md) | In-process 1,460 ticks stay decoupled; cross-process resume is the weak seam. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Manifests and leaderboards pin the hash; the pinned catalog itself is not retained. |

## Findings by severity

| Severity | Count | Ids |
|---|---|---|
| Critical | 0 | - |
| High | 1 | F1 |
| Medium | 3 | F2, F3, F4 |
| Low | 4 | F5, F6, F7, F8 |

See [findings-and-fixes.md](findings-and-fixes.md) for exact file/symbol fixes.

## Evidence labels

- **source-verified** - read in this checkout (source or catalog JSON).
- **docs-verified** - stated by the named `lat.md` page.
- **static-trace** - caller chain followed by grep/read, not executed.
- **runtime-probed** - none. The operator brief limited this run to static evidence: no tests, benchmarks or season simulations were run, and no Bun probe was executed. Every finding below therefore rests on a file/symbol pair with its live-caller chain.
