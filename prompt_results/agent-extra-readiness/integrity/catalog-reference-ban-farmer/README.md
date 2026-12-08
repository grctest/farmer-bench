# Catalog reference ban farmer

Audit of one narrow lens: **stored state holds copied ids, never live catalog objects**. Entity: an AI agent playing a full season through the public tool surface and then editing a catalog register between sessions to confirm an archived run is unaffected.

## Overall verdict

**Partially functional -> Partially functional.** The reachability guard is real and runs on the facade transitions that feed a normal season, and `detachCatalogReferences` clones catalog leaves at `endPhase`. But the guard is *not* on the persistence commit boundary the design doc claims, and its fingerprint heuristic both defeats detach for exact-shape copies and leaks catalog rows across runs through a process-global set.

Enhancement pass: 1 confirmed, 2 corrected, 0 invalidated, 0 new. FB09-H1 was re-graded High -> Medium (persisted state is JSON-detached and restore re-checks it, so the gap is defense-in-depth/doc drift); FB09-L1's doc line was corrected to 43. Runtime not re-probed.

## Technical vs economic result

- Technical: guard is exposed, reachable and executed on `createRun`, `restoreRun`, `endPhase` and session boot. Persistence writes bypass it. Detection has false-positive and cross-run contamination modes.
- Economic: a catalog edit cannot change a stored run *through a shared reference that the facade guard sees*; a run persisted through the raw store path, or one whose row matches a stale fingerprint, is not covered by the guarantee.

## Documents

| Document | Stage |
| --- | --- |
| [stage-1-orientation.md](./stage-1-orientation.md) | Observation tools distinguish stored ids from catalog definitions |
| [stage-2-catalog-load.md](./stage-2-catalog-load.md) | Stable catalog bundle identity |
| [stage-3-state-population.md](./stage-3-state-population.md) | Tools copy ids, not objects |
| [stage-4-guard-invocation.md](./stage-4-guard-invocation.md) | `assertNoCatalogReferences` on commit and reload |
| [stage-5-mutation-probe.md](./stage-5-mutation-probe.md) | Catalog edit between sessions |
| [stage-6-serialization.md](./stage-6-serialization.md) | Snapshot contains ids, not embedded objects |
| [stage-7-long-season.md](./stage-7-long-season.md) | Fixed-seed season stays decoupled |
| [stage-8-evidence-settlement.md](./stage-8-evidence-settlement.md) | State unaffected by catalog edits |
| [findings-and-fixes.md](./findings-and-fixes.md) | Ranked findings |
| [verification.md](./verification.md) | What was and was not verified |

## Fixed evidence setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime is **not re-probed**; findings are source-verified unless labelled otherwise. Evidence classes used: source-verified, committed-artifact, historical.
