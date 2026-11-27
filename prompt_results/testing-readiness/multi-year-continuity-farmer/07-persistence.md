# 07 — Persistence, archives, hashes, and results

**Result: HELD (source-verified only). Evidence label: source-verified** (no runtime probe).

## Design intent

`lat.md/persistence.md#Run store`, `#Manifests and archives`; `lat.md/provenance-integrity.md#Snapshot integrity`: snapshots, archives and seals stay chain-valid; results comparable across years.

## Observed implementation

- `src/farmbench/persistence/run-store.ts:264-284` — `openRunStore` is defined here (the prompt cites it correctly for this file; other prompts cite it under observability/timeline — see the adversarial audit F-6).
- `src/farmbench/persistence/archive.ts` — archive writers/readers present.
- `src/farmbench/engine/scoring.ts:968` — `scoreFarmRun(state, opening, …)` takes the opening state explicitly, so multi-year profit is measured against the run's true opening rather than a per-year reset.
- `src/farmbench/validity/retention.ts:16,61` — immutable retention records and evidence index keyed by `@lat` provenance.
- `src/farmbench/engine/observe.ts:2280` — `buildObservation` publishes year-indexed deadlines/quality/owner state to the agent.

## Assessment

The persistence and scoring seams carry cross-year context. No runtime probe replayed a multi-year archive or verified hash chain; those remain unverified at runtime.
