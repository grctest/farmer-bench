# Stage 4 — Warning reach

**Question:** drive `lodBriefingWarning`; is the non-null warning actually embedded in observation,
or lost before the agent sees it?

## What works (source-verified)

- `src/farmbench/engine/spatial/parallel/lod.ts#lodBriefingWarning` (`:66-68`) returns
  `decision.warning` verbatim; `enforceLOD` calls it (`:83`) and throws if a degraded decision
  yields `null` (`:84-86`).
- The real reach path is: `decision.warning` → `src/farmbench/engine/spatial/grid-tick.ts:787`
  `entry.lodWarning` → `:1614-1629` notice `NOTICE-GRID-LOD-<fieldId>` / code `GRID_LOD_DOWNGRADE`
  / `message: entry.lodWarning` → `src/farmbench/engine/observe-views.ts:5184-5234` notice
  projection → `src/farmbench/engine/observe.ts#buildObservation` (`:4013`, notices at `:4076`,`:4383`).
- `get_grid_status` exposes `lod.warning` to an agent that asks for it
  (`tools/registry/grid.ts:105-121`), with the dispatcher supplying `gridWorld`/`seed`/`rollupCache`
  (`runner/dispatcher.ts:1537-1554`).

## What is broken or missing for the AI agent

- **`lodBriefingWarning` has no independent live caller (L1).** Its only caller is `enforceLOD`
  inside `lod.ts`; `ensureFieldGrid` takes `enforceLOD(lodInput).decision` and discards the returned
  `briefingWarning` (`grid-tick.ts:757`). There is no reference to `lodBriefingWarning` in
  `observe.ts` or `observe-views.ts` (grep). `lat.md/spatial-internals.md:41` and the helper's own
  docstring (`lod.ts:62-63`, "observe.ts / W2-I bulletins embed this verbatim in the Morning
  briefing") are stale: the embedding is actually done from `decision.warning`, not by this helper.
- **The notice is passive and droppable (H2).** `src/farmbench/engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE`
  (`:4406-4532`) has **no** `GRID_LOD_DOWNGRADE` entry, so `noticeEnablingTool` (`:4562-4579`,
  `mappedNoticeTool` `:4551-4559`) returns `undefined`. `observe-views.ts:5200-5234` classifies it
  as passive: actionable notices fill `MAX_OBSERVED_NOTICES = 100` (`:30`) first and passive notices
  only occupy leftover room (`providers.md:79` explicitly documents "passive notices only filling
  the remainder"). `src/farmbench/providers/prompt.ts:703-707` further truncates the prompt's notice
  list to the last 25. A busy 365-day farm can therefore drop the downgrade before the agent sees
  it — exactly the "advisory-only record" the lens treats as a finding.
- **`buildObservation` carries no grid telemetry at all.** No `lod`/`cellM`/`warning` field is
  projected (Stage 1), so there is no non-notice path into the morning briefing.
- **Not Morning-only (L2).** `grid-tick.ts:1614-1629` emits on every phase tick; dedupe by id
  prevents repeats but does not gate the phase. `lat.md/spatial-internals.md:41` claims the notice
  goes "into the Morning briefing", which the code does not enforce.

## Fix

- Register `GRID_LOD_DOWNGRADE: 'get_grid_status'` in `NOTICE_TOOL_BY_CODE` and give it priority in
  `observe-views.ts` so it survives the 100-notice slice (and the prompt's 25-notice slice).
- Project `grid.lod` into `buildObservation` and have that projection call `lodBriefingWarning`,
  making the named helper genuinely live; gate emission to `clock.phase === 'morning'` or correct
  the docs.

*Evidence: source-verified; no dispatcher probe was run.*
