# Stage 3 — Night close

A real Night `endPhase` writes `q_day` for every dirty cropped cell exactly once. `[SOURCE][RUNTIME]`

## Live caller chain

```
agronomy.ts (tail of createAgronomySystem().run)
  → grid-tick.ts#applyGridTickToState:809
      → if clock.phase === 'night' && isCroppedField(field)        (:859-861)
          → closeNightChunks:677-800
              → kernels.ts#closeDayCell:271                        (:761-765)
              → zero accumulators + tick weights                    (:766-775)
              → dirty.clear(chunkId)                               (:777)
              → qDayRollup({cellsByZone, zoneAcres})               (:788)
      → state.gridQuality.fields[fieldId] = {qDay, qDayByZone, ...}(:871-877)
```

`closeNightChunks` is module-private (not exported), so the only route in is through `applyGridTickToState`. `[SOURCE]`

## Verdict

PASS — the kernel write is on the live tick path, not a bench helper.
