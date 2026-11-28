# Stage 7 — Live caller

Night close and zone means both consume these strips. `[SOURCE]`

## Caller chain

```
agronomy.ts → grid-tick.ts#applyGridTickToState:859-877 (night)
  → closeNightChunks:677
      → zoneStripsForField:700-704 (when zone-index cache misses)
      → strip walk to cell indices :710-715, cached by id:acres signature :694-722
      → qDayRollup :788 → state.gridQuality.fields[fieldId] :871-877
tools/registry/grid.ts#liveGridSummary:56-68
  → zoneStripsForField(...) for zoneMoistureMm via cachedZoneMean
```

`grid.ts#hashCells` covers the rasters at commit (`snapshotGrid`, `refreshChecksum`, `gridLiveChecksum`). `[SOURCE]`

## Verdict

PASS — the strip builder has two live callers (Night close and the grid tool), and zone index lists are cached by zone signature so the strip walk pays once per stable zone set.
