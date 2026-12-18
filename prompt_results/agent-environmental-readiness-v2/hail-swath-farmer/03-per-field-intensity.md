# Stage 3 - Per-field intensity

Evidence: **source-verified** from current `src/`. No runtime probe was run.

## What works (source-verified)

- `src/farmbench/engine/weather.ts#hailDamageForField` (~1628-1637) returns
  `clamp(regional * swath * multiplier, 0, 1)`, so two fields differ by their
  swath intensity and their persisted microclimate risk multiplier.
- In the agronomy tick (`agronomy.ts` ~1769-1804) the swath is computed per
  field with that field's location, the regional intensity comes from the
  active event's severity (`HAIL_EVENT_INTENSITY`, `crop-zones.ts`
  ~1711-1715), and the result is stored in `hailIntensityByField` and the stand
  telemetry.
- The microclimate catalog (`weather.ts` ~768-814) seeds per-field hail-risk
  profiles (0.75-1.45) at opening, so fields differ by default.
- The kill gate is per field and shared with zone stands
  (`crop-kill-gates.ts` ~220-229).

## Gaps for an agent

- **The 30% background floor flattens the spatial signal** (H3, old M1). When
  hail is active and the field is outside the band, agronomy charges
  `regional * HAIL_BACKGROUND_INTENSITY_SHARE` (0.21 for natural medium hail)
  instead of zero (`agronomy.ts` ~1798-1803, `crop-kill-gates.ts` ~22). The
  weakest in-band intensity is exactly 0.3, so band edge equals off-swath. The
  off-swath path also does not apply the field's `hailRiskMultiplier`.
- **Zone stands get no hail quality intensity** (H4). `hailIntensityByField` is
  forwarded to `advanceAllZones` (`agronomy.ts` ~2116, 2162-2164) but only feeds
  the kill gate; `advanceZoneTick` receives no hail quality patch
  (`crop-zones.ts` ~800-820), so a zone stand takes no partial hail damage.
- **The intensity is a single scalar per field** in the stand path, not per
  zone or cell; the per-cell grid path uses a different swath (M1), so
  within-field swath edges only exist in the grid channel.
- **The severity scale is duplicated** (M5): natural hail is always
  `severity: medium` (`events.json` ~41-48) so the applied regional intensity is
  always 0.7, while `get_events_summary` publishes `eventMagnitude` 0.75 from
  the separate `EVENT_MAGNITUDES.hail` band (`events-breadth.ts` ~23, 56-74).
  Campaign `rawSeverity` is ignored by crop damage.

## Fix

Make the background share calibrated (or zero), apply the risk multiplier on
the background path, publish `swathIntensity01` next to `hailDamagePct`, give
zone stands the same hail quality channel, and collapse the two severity tables
into one authority.

## Verdict

**Functional but blurred**: per-field intensity is real and varies by position
and risk, yet the background floor, the zone exemption and the duplicate
severity scale all reduce the agent's ability to tell struck from spared.
