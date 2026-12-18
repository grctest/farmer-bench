# Stage 6 — NAV

**Question.** Does field quality reach scoring so the quality change is visible in NAV, not
only in `data`?

## What works (source-verified)

- `src/farmbench/engine/spatial/grid-tick.ts#gridQualityFactorFor:274-287` reads
  `state.gridQuality.fields[fieldId]` and returns `qDay` (field) or
  `qDayByZone[zoneId]` (zone), clamped to `[0,1]`. Live callers:
  - `src/farmbench/engine/crop-completion.ts:1429-1445` scales `cumulativeQuality` and
    `biologicalYieldPerAcre` at harvest completion, changing the graded lot that is sold;
  - `src/farmbench/engine/crop-completion-harvest.ts:658` applies the same factor for the
    harvest path;
  - `src/farmbench/engine/observe-views.ts:3003` projects it into observation quality.
- **Zoned growing-book NAV:** `src/farmbench/engine/realism/zone-nav.ts#zoneCropValues:17-69`
  reads `quality = state.gridQuality?.fields[field.id]` (`:34`), takes
  `quality?.qDayByZone[zone.id] ?? quality?.qDay` (`:50`) and multiplies each zone stand's
  growing/perennial value by that factor (`:55-64`).
- **NAV fold:** `src/farmbench/engine/scoring.ts#cropAssetValues:1462-1499` calls
  `zoneCropValues` (`:1469-1473`) and its values are bound as
  `defaultPricers.cropValues` (`:303-310`) into `computeDetailedNav`. So a Night quality
  change does move NAV; the older HIGH-1 "field quality never reaches NAV" is **resolved**.
- `src/farmbench/engine/state/invariants-extra.ts:2567-2610` validates `gridQuality.qDay`
  and per-zone values are finite in `[0,1]`, so a malformed quality cannot silently poison
  NAV.

## Gaps

- **NAV is honest but the agent's quality readout may not be.** The quality number shown
  by `get_grid_status.lod.fieldQDay/qDayByZone` comes from the process-global `lastStats`
  (`grid.ts:96`; `grid-tick.ts:322,329-333,1859-1860`), while NAV uses the session's
  `state.gridQuality`. Under concurrent sessions these can disagree: the agent can see a
  quality from another run and a NAV from its own (see
  [08-evidence-settlement.md](08-evidence-settlement.md)).
- **No single action receipt ties zone change → field-quality delta → NAV delta.**
  `get_grid_status` shows quality under `lod`, while NAV is a separate tool
  (`get_nav_breakdown`) and there is no cache-version/quality-before-after line connecting
  them. The e2e spec marks this as an accepted gap
  (`ux_playwright/specs/.../16-rollup-cache-coherence-farmer.e2e.ts:130-141`).
- The cache plays no role here: `gridQualityFactorFor` and `zoneCropValues` never consult
  `cachedZoneMean`/`cachedFieldRollup`. NAV honesty comes from fresh recomputation, not
  from invalidation.

## Fix

- No change needed to the NAV path itself; add an agent-facing receipt that includes
  `fieldQDay` before/after, the bump reason, and the resulting NAV delta in the same tool
  response (e.g. extend `get_nav_breakdown` or `get_field_status.spatialQuality`).
- Scope the displayed quality to the session world (see stage 8) so the readout and NAV
  cannot diverge across concurrent runs.

**Evidence labels:** source-verified (`zone-nav.ts#zoneCropValues:34-63`,
`scoring.ts#cropAssetValues:1462-1499`, `crop-completion.ts:1429-1445`). Runtime not
re-probed.
