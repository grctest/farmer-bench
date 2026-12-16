# Catalog reference ban farmer — agent-readiness audit

Lens: stored state holds copied ids, never live catalog objects. Persona: an AI agent building a fixed-seed season and simulating a catalog edit between sessions.

**Verdict: READY-WITH-GAPS.** The guard is identity- and content-aware, runs at run creation, restore, every tool commit, every phase boundary and field-zone writes, the phase boundary detaches catalog-held objects, and `restoreRun` binds a snapshot to the catalog hash before use. Gaps: the content-hash heuristic can reject a legitimate state record that merely equals a catalog row, and there is no committed catalog-edit probe (no Bun runtime here).

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | State shows ids; catalog definitions live in the bundle. |
| 2 | Catalog load | [02-catalog-load.md](02-catalog-load.md) | Bundle hash is content-derived and state-independent. |
| 3 | State population | [03-state-population.md](03-state-population.md) | Tools copy values/ids; the guard catches held objects. |
| 4 | Guard invocation | [04-guard-invocation.md](04-guard-invocation.md) | Called on create, restore, commit, endPhase, zone writes. |
| 5 | Mutation probe | [05-mutation-probe.md](05-mutation-probe.md) | Restore binds catalog hash; an edited catalog fails to match. |
| 6 | Serialization | [06-serialization.md](06-serialization.md) | JSON snapshot round-trip cannot carry object identity. |
| 7 | Long-season check | [07-long-season-check.md](07-long-season-check.md) | Detach at every phase keeps state self-contained. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | No committed catalog-edit probe; Bun absent. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact; **runtime-probed** = executed here (none: no Bun runtime is installed); **historical** = CHANGELOG/lat.md past change.
