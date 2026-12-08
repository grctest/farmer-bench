# Stage 8, 11: drainage/water interaction and zonal settlement/NAV

Entity: one field's zones. seed 42, `realism_v1`, cell 5 m, 365 days.
Runtime **not re-probed**.

## Evidence matrix

| Gate | Claim | Evidence | Class |
|---|---|---|---|
| Exposed | Tile defaults 15 m/1.1 m/12 mm-day/95,000¢/ac | `src/farmbench/engine/tile-drainage.ts:70` | source-verified |
| Executed | Drain via `tileDrainageForSoilWater` | `tile-drainage.ts:229`; `agronomy-field-weather.ts` | source-verified |
| Executed | Waterlogging factor / trafficability gain used internally | `tile-drainage.ts:293,368` (called `:281,420,765`) | source-verified |
| Executed | Blowout apply/repair; Night effects | `tile-drainage.ts:465,572,591,748` | source-verified |
| Effective | `zoneCropValues` values zone stands; field stand skipped when zones exist | `src/farmbench/engine/realism/zone-nav.ts:26-75` | source-verified |
| Effective | `fieldZonesYieldFactor` applied to zone growing value | `zone-nav.ts:62-74` | source-verified |
| Effective | `computeNav` delegates zone values to NAV | `src/farmbench/engine/scoring.ts` (`cropAssetValues`); `zone-nav.ts` header contract | source-verified |
| Neutral | Standard runs: no zones → null → field stand path unchanged | `zone-nav.ts:33-36` | source-verified |
| Guard | Zone acres ≤ field acres | `field-zones.ts:166-170` | source-verified |

## Trace

- Drainage is field-level; zone water state is the field soil rolled up/down
  through `zoneSoils`. Night `drainageNightEffects` writes persisted field water
  state that the zone roll-up reads.
- NAV: `scoring.ts` calls `zoneCropValues` first; when it returns non-null the
  field stand is not also counted, so there is no double count. Per-zone values
  are summed then scaled by the acres-weighted `fieldZonesYieldFactor`.
- Standard: absent `field.zones` yields `null` from `zoneCropValues`, so NAV is
  byte-identical with the realism module present or absent.

## Stage verdicts

- **8 Drainage/water: functional (source)**; per-zone water is the field roll-up.
- **11 Zonal settlement/NAV: partially functional.** No double count between
  field and zone stands holds and standard-neutrality holds; but the enhancement
  pass confirmed from source that the yield factor IS applied on top of zone
  stand values that already embed zone potential (`crop-zones.ts:484-502` ->
  `zone-nav.ts:70-73`), so this is now asserted as NEW-01, a High defect, not a
  follow-up. Perennial zone value is not scaled, so the two asset classes differ.
