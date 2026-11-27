# 5 — Advance

`advanceAllZones` advances every zone exactly once per agronomy tick and is live.

- `[SOURCE]` `src/farmbench/engine/crop-zones.ts#advanceAllZones:637-642` is `zones.map(zone => advanceZoneTick(zone, input))` — one step per zone, no skips, no double-step.
- `[SOURCE]` Live caller: `src/farmbench/engine/agronomy.ts:1570` calls `advanceAllZones(field.zones, {day, yearIndex, phase, tMinC, tMaxC, gddScale: frost ? 0 : 0.25 * croppingFractionForField(field)})` inside the agronomy system's field scan, using field-local weather at the same per-phase GDD cadence as field stands. `lat.md/spatial-realism.md#Field zones:11` names this explicitly.
- `[SOURCE]` `gddScale` is shared across zones of a field (`frost`/`croppingFractionForField` computed once outside the `fields.map`), so no zone can be double-stepped by a per-zone branch; each tick passes `context.completedClock` (the phase just closed).
- `[PROBE]` `bun test tests/unit/engine/crop-zones.test.ts`: 12 pass, 0 fail. No live 365-day zone-advance trace was run in this audit (source-verified).

**Works:** one advance per zone per tick, live in the canonical agronomy slot. **Broken for an agent:** per-zone GDD is only visible via `get_field_status(include_zones:true)`, not in the morning briefing. **Fix:** surface zone `gddAccrued/gddTarget/stage` in `FieldObservation.zones` (stage 1 fix) so an agent can time harvest.
