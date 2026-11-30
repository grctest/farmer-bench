# Stage 08 — Failure modes and recovery

**Stage verdict:** Functional (**source-verified**).

| Guard | Source | Evidence |
| --- | --- | --- |
| Not cured → `NOT_READY` | `applyFinishedCompost:893` | source-verified |
| Windrow cap exceeded | `buildCompostPile:793` | source-verified |
| Owner-hour exceed for pile/turn | no gate in `tools/manure-storage.ts:160-190` | **M-07** — source-verified |
| Overflow / missed collection / dead stock / setback / winter ban | shared waste/manure engines | source-verified |
| Forged nutrient value | state-derived `applySoilAmendment` only | source-verified |
| Invariant cap drift | literals 12/12/24 | **M-05** — source-verified |

**Trace:** each live guard is specific and non-destructive; no forged lot or nutrient cash path. `fillKg` clamps negative deltas (`:416`).

**Findings:** [M-07](../findings-and-fixes.md), [M-05](../findings-and-fixes.md).

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `observe-alerts.ts#noticeEnablingTool`, `repair / status path`. No dispatcher probe, live provider, `bun test` or full suite was run.
