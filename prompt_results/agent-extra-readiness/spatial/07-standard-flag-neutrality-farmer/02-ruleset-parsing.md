# Stage 2 — Ruleset parsing

Question: is `realism_v1` the only ruleset resolved, stamped exactly as documented?

## What works

- **source-verified** `run-config.ts#resolveRunConfig` (:202-250) always sets
  `rulesetId: 'realism_v1'` with no input branch, and always stamps
  `livestock: { detail: 'individual' }` and the resolved `spatial`.
- **source-verified** `resolveSpatialConfig` clamps `cellM` to 1/5/10 (RangeError otherwise) and
  fills `zonesEnabled`/`gridEnabled` from `SPATIAL_DEFAULTS` when absent (:112-124).
- **source-verified** `resolveRunConfig` is called by `facade.ts#createRun` and the runner entry points, and `applyRunConfigToState` writes the stamp into state.

## Gaps

- `RunConfigSelection.livestockDetail` exists (:22) but is never read: the config always uses
  `'individual'`, and `resolveLivestockDetail` (:128-140) is called only by tests. An explicit
  `livestockDetail: 'herd'` is silently ignored rather than disclosed.

## Fix

- Either consume `selection.livestockDetail` through `resolveLivestockDetail` (and refuse non-default values under realism) or remove it from the selection type; in both cases disclose an ignored value.
