# Findings and fixes — yard-runoff-ditch-contamination-farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` on 2026-11-30; the existing result folder was read for historical leads only. Evidence labels: **source-verified** (direct current-source reads), **committed-artifact** (checked-in runner/lens/baseline config). No live model provider, no full test suite and no `bun test` were run this pass; source-verified and committed-artifact claims only. Prior runtime probes were not repeated.

## Still open (2)

### High — Hardcoded containment neutralises routing at its only Night caller [source-verified]
automation.ts#advanceDrainageNight calls drainageNightEffects with yardRunoffTowardDitch:false and contained:true (:244-245), so yardRunoffRouting (:683) always returns a zero conveyance share at runtime and no contamination event or neighbour complaint can ever fire from this lens — the central suspected seam still reproduces.

**Fix:** Drive those two arguments from persisted yard containment state and the seeded rain event in tile-drainage.ts/automation.ts, with an exposed containment action, so an uncontained yard on a rainy night routes effluent and books a priced complaint.

**Positive regression:** An uncontained yard beside a ditch on a seeded rain night produces a contamination/complaint consequence at seed 1.

**Negative regression:** A contained yard routes zero effluent; a forged caller containment flag is ignored without persisted state.

### Medium — No enabling yard-status readout for containment/ditch distance/last rain [source-verified]
There is no consolidated yard readout exposing containment state, ditch proximity (community.ts#WATER_SETBACK_MIN_DISTANCE_M / WATER_SETBACK_NEIGHBOUR_ID) and the last rain event, so the agent cannot see the inputs that govern routing.

**Fix:** Publish containment, ditch distance and last rain from tile-drainage.ts and community.ts in the field/yard status with an enabling containment tool.

**Positive regression:** Status shows the same inputs yardRunoffRouting (:683) consumes.

**Negative regression:** No ditch nearby means no proximity warning; stale rain is not cached into the readout.

## Resolved since the prior audit

- **Read-only conveyance share / Night maintenance / manure complaint path — RESOLVED.** tile-drainage.ts#waterwayConveyanceShare (:361) and #waterwaySedimentLossKgHa (:615) feed live settlement via drainageNightEffects; automation.ts#advanceDrainageNight (:227) maintains Night effects and the community complaint path is live. **[source-verified]**

## Evidence chain / working mechanics (not findings)

- tile-drainage.ts#yardRunoffRouting (:683), #waterwayConveyanceShare (:361), #waterwaySedimentLossKgHa (:615), #drainageNightEffects **[source-verified]**
- automation.ts#advanceDrainageNight (:227, caller at :414 with yardRunoffTowardDitch:false / contained:true at :244-245) **[source-verified]**
- soil.ts#runoffForField; community.ts#WATER_SETBACK_MIN_DISTANCE_M, #WATER_SETBACK_NEIGHBOUR_ID; water-rights.ts#fieldSetbackDistancesFromFeatures (:1084) **[source-verified]**

