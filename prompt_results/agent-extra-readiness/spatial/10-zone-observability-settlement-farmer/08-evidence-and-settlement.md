# 8 — Evidence and settlement

Fanout, notices, lifecycle mutations and idempotent settlement are source-verified and partly probe-verified; a full realism plant→harvest season was not run in this audit.

- `[PROBE]` Evidence collected: `realism_v1` seed-1 run shows one zone `Z-01` with no stand; fanout covered all zones with explicit skip codes; `mixedFieldNotice` head-lined skips; `applyZoneCompletion` settled once and then no-op'd with the commit bit; `crop-zones.test.ts` 12/12 and `grid-tick-wiring.test.ts` 17/17 passed.
- `[PROBE]` Not run: an actual multi-zone plant→advance→harvest→settle cycle through public tools on a 365-day season — the seeded realism field has a single zone with no live stand, and no planting work order was executed. The exactly-once claim for harvest settlement is therefore source-verified plus helper-level probe, not a full-season runtime proof.
- `[SOURCE]` `lat.md/spatial-realism.md#Field zones:9-13` and `lat.md/engine-support.md#Zones and spatial readers:71-73` describe the intended lifecycle; both are consistent with the source except for notice persistence (stage 3) and helper self-sufficiency (stage 7).
- `[SOURCE]` `src/farmbench/engine/observe.ts#buildObservation` omits `zones`; `get_field_status`/`get_zone_detail`/`get_zone_alerts` are the agent's route to per-zone state and alerts.

**Works:** no silent zone skip in the immediate tool response and no double settlement in the live scheduler path. **Broken for an agent:** durable skip/zero-row evidence is missing, and full-season exactly-once settlement is asserted by tests rather than a public probe. **Fix:** persist zone outcomes, add zone slices to observation, and add a scripted realism season probe that asserts one plant, N advances, one harvest and one commit per zone with final NAV.
