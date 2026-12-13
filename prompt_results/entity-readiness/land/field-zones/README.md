# field_zones entity-readiness audit

- **Entity:** the spatial `zones` of one field (1-6 management zones, each with its own soil and `yieldPotentialPct`) - not a purchasable parcel.
- **Prompt:** `prompts/plan-prompt/land-07-field-zones.md`
- **Target:** `prompt_results/entity-readiness/land/field-zones/` (this folder, replacing the earlier run)
- **Evidence base:** current `src/farmbench` tree read directly, plus `lat.md/*.md` as intent only. No runtime probe, no `bun test`, no full check chain, no live model provider. Runtime behaviour is **not re-probed**.
- **Overall verdict:** **Partially functional** (technical) / **Not verifiable** (economic)
- **Technical support:** zone commit, validation, rollback, persistence, work-order slicing, boundary commits, history mirroring, NAV and alerts all exist and are wired. Gaps: zone planting bypasses the field's soil-class yield ceiling, per-zone pest/disease spillover is never invoked, and two zone fields/helpers have no writer or caller.
- **Economic result:** Not established. No fixed-seed run; zone-level profitability is not claimed.
- **Seed / ruleset / scenario / horizon:** none executed. Intended record: seed 1, `realism_v1`, `--cellM 5`, opening scenario, one field, 365 days. In `verification.md`.

## Stage matrix

| # | Stage | Verdict | Gate summary |
|---|-------|---------|--------------|
| 1 | Identity, catalog and discovery | Functional | 1-6 zones, bounds enforced, readers expose them |
| 2 | Zone commit and rollback | Functional | atomic writer, specific refusals, no partial field |
| 3 | Lease terms and renewal | Functional | notice 185, installments [1,215], 14-day renegotiation |
| 4 | Soil state and quality | Functional | per-zone soil, 8,000¢/ac NAV bucket |
| 5 | Field condition and trafficability | Functional | trafficability, water stress, runoff, microclimate |
| 6 | Crop history and rotation memory | Functional | 4-season bound, zone merge, penalty floor |
| 7 | Spatial zones and per-zone truth | Partially functional | commit/NAV/alerts live; class multiplier lost (FZ-01), zone soils not rolled up (FZ-02) |
| 8 | Drainage and water interaction | Functional | tile curves, blowout/repair, Night effects |
| 9 | Zone work-order slicing | Functional | zoneId/zones[] resolved and committed per zone |
| 10 | Observation and alerts | Functional | zone rows, briefings, near-term deadlines |
| 11 | Zonal settlement and NAV | Functional | zoneCropValues in NAV, no double count, harvest settles per zone |
| 12 | Profit, invariants and repeatability | Not verifiable | no runtime; invariants source-read |

## Findings summary

| Severity | Count |
|----------|-------|
| Critical | 0 |
| High | 0 |
| Medium | 2 |
| Low | 3 |

1. **FZ-01 (Medium)** - Zone planting hardcodes `soilClassMultiplier: 1`, so a zoned stand ignores the field's soil-class ceiling that whole-field planting applies. `src/farmbench/engine/crop-zones.ts#plantZone` (516, 559) vs `src/farmbench/engine/crop-completion.ts` (808, 1037, 1129).
2. **FZ-02 (Medium)** - Zone soil writes (`irrigate_run`, E-kernel spray) update `zoneSoils` only; the field's `soil` and the NAV soil-quality bucket never consume them, and `rollupSoilWeighted` has no caller. `src/farmbench/engine/crop-zone-commit.ts` (1470-1580); `src/farmbench/engine/field-zones.ts#rollupSoilWeighted` (196); `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` (613-661).
3. **FZ-03 (Low)** - `zoneStandPlanterParity` has no caller (not even tests). `src/farmbench/engine/crop-zones.ts#zoneStandPlanterParity` (594-616).
4. **FZ-04 (Low)** - `field.zoneSpray` has no writer, so the per-zone annual-rate/block reads see an empty map. `src/farmbench/engine/state/field-state.ts` (174); `src/farmbench/tools/work-order-label-checks.ts#checkZoneSprayBlocks` (433).
5. **FZ-05 (Low)** - `fieldZonesYieldFactor`/`rollupZoneScalars` are display-only roll-ups in `describeFieldZones`; they do not settle yield. `src/farmbench/engine/field-zones.ts` (174, 253, 556-557).

See `findings-and-fixes.md` and `verification.md`.
