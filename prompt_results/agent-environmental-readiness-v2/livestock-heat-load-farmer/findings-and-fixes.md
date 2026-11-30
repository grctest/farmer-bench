# Findings and fixes — livestock heat-load farmer (renewed analysis, 2026-11-30 current-source trace)

Evidence: **[S]** source-verified, **[A]** committed-artifact. No live provider, full suite or `bun test` run; no source/test/lat.md edits. Scope: ambient tMax heat load on intake, gain, milk and fertility with shelter mitigation.

## Current findings

### F1 — Medium [S] Safety notices can be silently truncated
`livestock-husbandry.ts:580` returns `notices.slice(0, 3)`; heat/thermal notices appended earlier in the same pass can be dropped, hiding the explanation for a health or mortality loss. **Fix:** prioritise heat/cold safety notices before the slice or remove it. **Positive regression:** a hot night with three prior notices still surfaces the heat warning. **Negative regression:** a cool, notice-free night returns an empty list.

### F2 — Medium [S] Shelter intake recovery is species-limited while mortality relief is universal
`livestock-husbandry.ts:288-292` applies dairy-specific ration recovery (`dairy_cow` checks) and shear relief only for sheep, whereas `mitigateThermalLoad` (`livestock-ration.ts:861-889`) cuts thermal health penalty/mortality for any sheltered herd. A beef herd in a barn pays full appetite loss while receiving mortality relief. **Fix:** generalise intake recovery to any applied `shelterThermalRelief` with a species-specific share. **Positive regression:** a sheltered beef herd shows partial intake recovery under heat. **Negative regression:** an unsheltered herd shows none.

### F3 — Medium [S] Two heat-intake computations remain per tick
`livestock-husbandry.ts:209-270` computes a shared `heatFactorForHerd(...)` for gain/yield, but `livestock-tick.ts:732` still calls `heatIntakeFactor(runWx.tMaxC)` separately for health/mortality, with different fallbacks. **Fix:** compute one factor in `thermalReserveForHerd` and pass it through `herdDiscipline` for gain, yield and mortality. **Positive regression:** tick and husbandry report the same applied heat factor for one herd/day. **Negative regression:** a neutral-temperature day yields factor 1 in both paths.

### F4 — Low [S] Heat thresholds are unsynchronised literals
32 °C intake onset (`livestock-ration.ts:812,876,920`), 35 °C health band (`:917`), 27 °C fertility threshold (`:769`) and `HEAT_DANGER_THI = 80` (`livestock-depth.ts`) are independent literals with no shared table. **Fix:** publish a single `HEAT_BANDS` table in `livestock-ration.ts` and derive THI/fertility helpers from it. **Positive regression:** changing one table value moves all three band onsets. **Negative regression:** a herd below every band shows factor 1 and no danger notice.

## Resolved since the prior audit

- **Former H1 — `get_herd_status` regime-blind:** RESOLVED. `tools/registry/foundation.ts:84,219,245` uses `weatherForStateRead` with the run seed/climate, matching the nightly tick (`livestock.ts:377-386`) and observation (`observe-views.ts:2144`). [S]
- **Former M5 — tool-driven breeding used raw weather:** RESOLVED. `tools/livestock/registry-livestock-husbandry.ts:421-426` uses `weatherForRunDay` with `climate`/`yearIndex`, matching `advanced-reproduction.ts:227-237`. [S]
- **Prompt's suspected dead reproduction path:** never reproducing — `advanceReproductionNight` passes regime-aware `tMaxC` into `conceptionProbability` (`advanced-reproduction.ts:233-237`, wired at `labor-system.ts:690`). [S]

## Verified working (not findings)

`heatIntakeFactor`, `thermalBandsForDay`, `shelterThermalRelief`, `mitigateThermalLoad`, `heatFertilityFactor`/`thiConceptionPenalty` (`livestock-breeding.ts`) and `conceptionProbability` exist; the nightly tick applies thermal load to gain, milk and mortality; `WELFARE_MINIMUM_STANDARD` (`livestock-constants.ts`) is published. No runtime probe or artifact regeneration.
