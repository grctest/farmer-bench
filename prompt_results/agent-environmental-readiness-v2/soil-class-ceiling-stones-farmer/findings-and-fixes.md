# Findings and fixes — soil-class ceiling stones farmer (renewed analysis, 2026-11-30 current-source trace)

Severity-ranked against current `src/`. Evidence: **[S]** source-verified, **[A]** committed-artifact. No live provider, full suite or `bun test` run; no source/test/lat.md edits. Scope: inherent soil grading only.

## Current findings

### F1 — Medium [S] Harvest-time compaction uplift ignores implement weight/tyre pressure
`soil-grading.ts#soilGradingQualityFactor:437-446` calls `compactionUplift` with only `saturation` and `waterFilledPoreSpace`; `SoilGradingQualityInput` has no weight/pressure fields. The work-order path does pass them (`crop-completion.ts:1026`), so harvest settlement understates wet-ground damage. **Fix:** extend the input with harvest implement weight/pressure and thread them from `crop-completion-harvest.ts`, or align the WFPS threshold to the trafficability band and label the term a proxy. **Positive regression:** a heavy harvester on wet ground yields lower settled quality than a light one at equal WFPS. **Negative regression:** dry ground produces zero uplift regardless of implement weight.

### F2 — Medium [S][A] Profit lens covers stone load only, not class ceiling or stale lime
`lensCounterfactuals['soil-class-ceiling-stones-farmer']` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:733-739`) is `fieldLens(..., {stoneLoad:0,...FERTILE}, {stoneLoad:3,...DEPLETED}, ['clean','stony'])` — it mixes stone load with starting fertility and never exercises class ceiling, wet compaction or stale lime; the published seeds in `docs/reference/scripted-year-baseline.json` are unprofitable. **Fix:** add class-ceiling and stale-lime arms at fixed fertility plus a profitable seed. **Positive regression:** a low-class arm NAV < high-class arm NAV at fixed fertility and stones. **Negative regression:** equal-stone arms differing only in starting fertility reproduce the old delta (proxy remains).

### F3 — Low [S] Stone picking reachable only through a generic work order
`stone_pick` is handled at `tools/registry-work-orders.ts:351` with no dedicated `pick_stones` tool; no such symbol appears in `src/farmbench/tools/`. An agent must discover the operation from work-order data. **Fix:** add a `pick_stones` alias tool or document the path in `lat.md/tool-catalog.md#Field and animals`. **Positive regression:** calling `pick_stones` reduces stone load and bruise risk. **Negative regression:** a field with zero stone load is a no-op with a clear code.

## Resolved since the prior audit

- **Former F1 — `buildObservation` published bare `soilClass`:** RESOLVED. `observe-views.ts:1572-1575` now publishes `soilClassMultiplier` and `evidenceStatus:'provisional'` alongside `soilClass`. [S]
- **Former H-1 — stale-lime drag unreachable within the horizon:** RESOLVED. `soil-grading.ts#limeStaleStatus:301-365` defaults to a within-horizon window; `crop-completion-harvest.ts:630-640` passes lime state and `limeStalenessYieldFactor` is applied. [S]
- **Former M-2 (part) — class-ceiling provenance absent:** RESOLVED in `get_soil_report` (`tools/registry/observe.ts:1030-1034`). [S]

## Verified working (not findings)

`soilClassYieldMultiplier` reaches settled yield via `crop-completion.ts:690,889,970`; stone damage/dockage are live (`soil-grading.ts:240-246,459`, `crop-completion-harvest.ts:226-259,612-628`); work-order wet compaction uses real weight/pressure (`crop-completion.ts:1026-1046`); class/stone/compaction/lime state is observable (`observe-views.ts:1572-1575`, `get_soil_report`). No runtime probe or artifact regeneration.
