# 03 Completion

## Scope

Does `applyZoneCompletion` fold exactly one zone into the field result?

## Implementation

`src/farmbench/engine/scheduler/zone-commit.ts#applyZoneCompletion`:

1. refuses non-100% zone progress with `TypeError`;
2. returns a no-op when `committedZones` already contains the zone;
3. computes `fraction = zone.acres / order.acres`;
4. for the six C-owned ops in `ZONE_COMMITTABLE_OPS`, calls
   `applyProportionalFieldEffect` (one zone's share);
5. returns `{state, order: commitZone(order, zoneId), committed: true,
   event: ZONE_COMPLETE}`.

The live caller is `runScheduler`
(`src/farmbench/engine/scheduler/index.ts` ~1153–1197): it iterates
`newlyCompletedZones(order, advanced)` and for each calls
`applyZoneCompletion`, then `applyZoneDECommit` (D/E ops only), then
`notifyZoneCommits(committedZones)`.

One quirk: `applyZoneCompletion` already returns the committed order, but the
scheduler ignores `result.order` and calls `commitZone(committed, zoneId)` a
second time (`index.ts` ~1169). Because `commitZone` returns the identical
reference when the bit is set, this is redundant, not double-applying
(finding F3).

## Probe evidence

`probes/probe-zone-commit-live.seed1.ts` (seed 1):

```
step 1: tick 17, status active, progressPct 78.51,
  zoneProgress {Z-01: 100, Z-02: 57.01},
  committedZones ["Z-01"],
  observation weedRisk.seedbank 0.18274982662959766,
  state phosphorusStratification 0.16733200530681513
step 2: tick 18, status complete, progressPct 100,
  zoneProgress {Z-01: 100, Z-02: 100},
  committedZones ["Z-01","Z-02"],
  observation weedRisk.seedbank 0.17587170824512632,
  state phosphorusStratification 0.14
zoneCompleteNotices: ["WO-001 zone Z-01 complete", "WO-001 zone Z-02 complete"]
```

Each tick folded exactly one newly completed zone; the second tick folded the
remaining zone and closed the order with `WORK_ORDER_COMPLETE`.

## Result

**Works**, with the redundant second stamp recorded as low-severity finding F3.
