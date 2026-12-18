# Stage 6 - Profit

## Assessment

- Erosion and runoff have four real profit channels, all source-verified in
  stages 3-5: nutrient and organic-matter loss (lower yield, more replacement
  fertilizer), the soil-memory yield penalty (up to 15%), neighbour standing
  (sale/purchase multipliers 0.95-1.05 plus the paid `respond_to_complaint`
  treadmill), and drainage asset condition. All settle through the ordinary
  ledger and NAV paths.
- The conservation response is priced: no-till/conservation tillage policies
  carry lower erosion multipliers (`src/farmbench/engine/tillage-policy.ts`,
  lines 19-56), cover crops cost seed and passes but build residue and N
  credit, and tile drainage relieves waterlogging. In the erosion channel
  itself the policy table offers only benefits for conservation systems, so
  the trade-off is the seedbed/weed work a till pass buys, not a priced cost in
  the table.
- **The committed lens evidence for this prompt is a proxy.** In
  `src/farmbench/runner/lifecycle-drivers-environmental.ts` (lines 790-796)
  `soil-erosion-runoff-farmer` is a `soilLens` that patches
  `soil.organicMatterPct + N` with the shared FERTILE/DEPLETED fixtures - the
  same transform as `rainfall-regime-farmer`, `flood-waterlogging-farmer`,
  `soil-texture-water-physics-farmer`,
  `nutrient-sufficiency-uptake-farmer`, `dryland-water-stress-farmer` and
  `wind-drift-downwind-exposure-farmer`. It is not wrapped in `proxyLens`, and
  it never varies cover, slope, residue or tillage.
- The committed `docs/reference/scripted-year-baseline.json` confirms it: the
  `soil-erosion-runoff-farmer` row has `deltaCents: 142479` and the identical
  `carefulHash`/`controlHash` as ten other lens rows (`0f6958...` / `f76b4b...`
  is shared by 11 lenses in total), with no `proxy` marker.
- Neither lens family measures erosion: `ENVIRONMENTAL_LENSES`
  (lifecycle-drivers-environmental.ts lines 22-28) is
  structure/soil-fertility/compaction/standing/honey, and
  `PAIRED_ENVIRONMENTAL_LENSES` (lines 1827-1860) is crusting/heat/frost/hail/pest.
- The three reference seeds are unprofitable (`docs/reference/scripted-year-baseline.json`:
  seeds 1/2/3 at -23.0M / -27.5M / -16.6M cents, 0 harvested crop lots under
  the scripted driver), so the committed evidence cannot show an
  erosion-responsive strategy beating a naive one. That baseline is general,
  not erosion-specific.
- No fixed-seed 365-day run was executed for this audit.

## Assessment of the edge

The externality is not cosmetic - it moves pools, yield, standing and cash -
but an agent optimizing profit under the current readouts cannot reliably price
the erosion decision: (a) bare fields are exempt from every consequence,
(b) the complaint fires regardless of conservation, (c) slope is a three-value
proxy, and (d) the only committed lens for this prompt is a fertility proxy
that would pass even if the erosion code were removed. Until the lens varies a
cover/tillage decision on an eroding field, the benchmark's erosion claim
rests on mechanism evidence, not on a priced outcome.
