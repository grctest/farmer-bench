# 7 — Settlement

`applyZoneCompletion` is idempotent on a committed zone, but the helper does not stamp the bit itself; the scheduler caller does.

- `[SOURCE]` `src/farmbench/engine/scheduler/zone-commit.ts#applyZoneCompletion:65-91` throws on an incomplete zone (`:71-73`), returns `{state, committed:false, event:null}` when `order.committedZones?.includes(zoneId)` (`:74-76`), otherwise applies a proportional field effect for C-owned ops (`till/mulch/roll/weed/stone_pick/bale_straw`, `:25-32,81-83`) and returns a `ZONE_COMPLETE` event. Crucially `:89` is `void commitZone;` — the bit is **not** written here.
- `[SOURCE]` Live caller: `src/farmbench/engine/scheduler/index.ts:970-1012` loops `newlyCompletedZones(order, advanced)`, calls `applyZoneCompletion(base, committed, zoneId, completedClock)`, then `committed = commitZone(committed, zoneId)` (`:985`), applies `applyZoneDECommit` for D/E ops, and finally `notifyZoneCommits(committedZones)`. That chain supplies the missing stamp.
- `[PROBE]` Synthetic `till` order with two 100%-complete zones: first call → `{committed:true, event:ZONE_COMPLETE, state changed}`; second call after `commitZone` → `{committed:false, event:null, state reference unchanged}`; second call with the same commit bit re-passed → same no-op. No double settlement.
- `[SOURCE]` `lat.md/engine-support.md#Zone commits and spatial health:77` says `applyZoneCompletion` "commits completed zones"; the source shows the caller is part of the commit contract.

**Works:** live settlement is exactly-once in the shipped scheduler. **Broken for an agent:** a new caller of the helper that forgets `commitZone` can double-apply effects; the doc overstates helper self-sufficiency. **Fix:** have `applyZoneCompletion` itself return the committed order (e.g. `{state, order: commitZone(order, zoneId), committed, event}`) and have the scheduler use the returned order; update the doc to the helper-plus-caller contract.
