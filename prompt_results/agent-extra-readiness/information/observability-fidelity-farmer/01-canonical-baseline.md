# Stage 1 — Canonical baseline

Capture canonical state for a fixed `--seed 1` before any fidelity transformation.

## What canonical state is

`FarmState = FarmCore & Partial<ExtendedFarmSystems>` with `schemaVersion` 1; absent
extension keys are omitted from canonical JSON (`engine/state/types.ts#FarmState`).
Canonical identity is `canonicalStringify` + `canonicalHash` over UTF-16-ordered keys
(`core/canonical.ts#canonicalStringify`, `core/canonical.ts#canonicalHash`); persistence
re-hashes on read (`persistence/snapshot-storage.ts#writeSnapshotImpl`,
`persistence/snapshot-storage.ts#parseSnapshotRow`), and `assertStateInvariants` rejects a
bad row (`engine/state/invariants.ts#assertStateInvariants`).

For a fixed seed the opening is deterministic: `createRun` resolves the run config and
builds the canonical `standard` opening (`engine/facade.ts#createRun`,
`engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`,
`engine/state/opening-scenarios.ts#buildOpeningState`). The seed drives weather and RNG
streams; `publishWeatherSeed` is the only seed-dependent field in the opening
(`engine/facade.ts#createRun`).

## Where fidelity touches this baseline

`resolveRunConfig` persists the fidelity level into `FarmState.runConfig.observability`
plus `noisePct`, `delayHours`, `missingRecordPct` and `ambiguousAlertPct`
(`engine/run-config.ts#resolveRunConfig`, `engine/state/advanced-systems-state.ts:44-54`),
and `applyRunConfigToState` stamps it into state (`engine/facade.ts#createRun`).

Consequence: at byte level the *same* seed/actions at two fidelity levels do **not** produce
identical canonical state, because the run configuration itself differs. That difference is
provenance (the level is part of the run's identity, and the invariant hub validates it:
`engine/state/invariants-advanced-systems.ts:425-428`), not farm outcome. No field, herd,
inventory, finance or ledger value is fidelity-derived. This is the correct reading of
"view-only", but it means an equivalence check must compare outcome state ignoring
`runConfig`, or compare `stateHash` of a state with the level normalized.

## Evidence

- `engine/run-config.ts#resolveRunConfig` sets `observability` from the selection or the
  difficulty tier default and appends `observability:<level>` to `profileIds`.
- `engine/facade.ts#createRun` → `applyRunConfigToState` → `assertStateInvariants`.
- `persistence/run-manifest.ts#writeRunManifest` records `stateHash` = `canonicalHash(state)`
  together with `observabilityLevel`, so the baseline is reproducible from the manifest.
- Opening variation only nudges soil water/nitrogen and machine condition and never touches
  cash/ledger (`engine/state/opening-scenarios.ts#buildOpeningState`).

**Runtime not re-probed.** No dispatcher probe was executed in this audit.
