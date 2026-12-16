# Consequence audit 01 - consequence state contract

## Scope
Whether a farm failure is represented by persisted, stamped, replay-stable state rather than a transient flag, notice or advisory projection. The contract surfaces audited are cause identity, severity, progression, spread, persistence, recovery, valuation/refusal, settlement, observability and integrity/replay.

## Run identity
- Seed `1`, ruleset `realism_v1` (the only ruleset), canonical opening, observability `full`, livestock detail `individual` (the resolved default), perturbation `baseline`, difficulty `standard`, stance `pragmatist`, horizon 365 days; 730-day and seeds `2`/`3` used only for carryover claims.
- Runtime was **not re-probed**. No dispatcher probe was authorized. No tests, lint, typecheck, `lat check` or provider were run.

## Evidence classes used
- **source-verified**: read directly in `src/farmbench/...` in this session.
- **committed-artifact**: stated by the committed `lat.md/` knowledge graph or `CHANGELOG.md` and not contradicted by source read here.
- **historical**: prior `prompt_results/` (none exist for cross-system).
- No **runtime-probed** claims.

## Overall verdict: Partially functional
The persisted-state spine is real: `FarmState` is immutable-spread with canonical JSON hashing (`src/farmbench/core/canonical.ts#canonicalHash`), snapshots re-verify their digest on read (`src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow`), and the invariant hub runs at night close and on snapshot reads (`src/farmbench/engine/state/invariants.ts#assertStateInvariants`). Cause-bearing records carry absolute year/day stamps (`src/farmbench/engine/state/foundation-seams.ts#HealthEpisodeState.startedYearIndex`, `src/farmbench/engine/state/record-state.ts#NoticeState.yearIndex`). Four contract gaps remain (one High, three Medium) where a disclosed or persisted consequence is not fully carried into settlement.

## Technical-support result
Sound. Type-checked state shapes, fail-closed readers and replay-stable hashing are present; no harness-crash path was found in the sampled seams.

## Economic result
Partially sound. Consequences are priced and NAV-visible, but the gaps below leave value or liability under-carried in the year-boundary and waste-settlement paths.

## Coverage caveats
A source-only sample across 642 source modules cannot prove every writer/reader pair. Claims are limited to the symbols read here. No runtime success is claimed.
