# Stage 1 — Identity and profile

## Scope

Verify that the vertebrate `goose` exists as one published profile (Geese, peak day 120, spread 90, active days 0–150, 0.03 damage/animal-day), that the damage cap and crop-value provisional are bounded, and that the record caps and observation age bound are enforced.

## Stage verdict

**Fully functional (source-verified).** Every profile field, cap and catalogue entry is present and bounded in current source. No runtime probe was run.

## Evidence matrix

| Gate | Exact source | Observed value | Evidence class | Pass |
|---|---|---|---|---|
| Identity | `src/farmbench/engine/wildlife.ts#WILDLIFE_PROFILES` (line 32) | key `goose`, `name: 'Geese'` | source-verified | yes |
| Season band | `WILDLIFE_PROFILES.goose` (lines 43–52) | `peakDay: 120`, `spreadDays: 90`, `vulnerableFromDay: 0`, `vulnerableToDay: 150` | source-verified | yes |
| Per-animal damage | `WILDLIFE_PROFILES.goose` | `damagePerAnimalDay: 0.03` | source-verified | yes |
| Host crops | `WILDLIFE_PROFILES.goose.crops` | `corn`, `corn_early`, `soybean`, `winter_wheat` | source-verified | yes |
| Aggregate cap | `MAX_WILDLIFE_DAMAGE_SHARE` | `0.18` (documented as under the 0.185 sum of the five species bands) | source-verified | yes |
| Crop value | `WILDLIFE_CROP_VALUE_CENTS_PER_ACRE` | `100_000` | source-verified | yes |
| Control cap | `MAX_WILDLIFE_CONTROLS_PER_FIELD` | `4` | source-verified | yes |
| Observation cap | `MAX_WILDLIFE_OBSERVATIONS_PER_FIELD` | `12` | source-verified | yes |
| Staleness bound | `WILDLIFE_OBSERVATION_MAX_AGE_DAYS` | `30` | source-verified | yes |
| Profile enumeration | `WILDLIFE_IDS` (line 126) | stable `Object.keys` order: deer, goose, crow, vole, rabbit | source-verified | yes |
| Control catalogue | `WILDLIFE_CONTROLS` (line 131) / `wildlifeControlCatalogue` (line 208) | goose targets: `bird_netting`, `repellent`; each publishes cost/efficacy/persistence/habituation/enablingTool | source-verified | yes |
| Invariant bounds | `src/farmbench/engine/state/invariants-extra.ts#assertCropAnimalCareState` (lines 617–647) | rejects controls > 4, observations > 12, unknown control ids, out-of-range day/value | source-verified | yes |

## Complete trace

- **Public exposure.** Profile is published through `buildObservation`'s top-level `wildlife.species` (`src/farmbench/engine/observe.ts`, lines 870–897): id, name, crops, peak/spread/vulnerable days, `damagePerAnimalDay`, `economicThreshold`, and `flockPhase`. `wildlifeControlCatalogue` is also attached to a successful install result and to the observation catalogue.
- **Registration / visibility.** Not a tool itself. The profile is consumed by the three tools in `src/farmbench/tools/registry/wildlife.ts#wildlifeToolEntries` (orders 91.1–91.3). All three are non-placeholder and provider-visible through `providerVisibleTools` (`src/farmbench/tools/registry.ts`, line 1006). No duplicate registration exists.
- **Availability predicate.** No state prerequisite (`available`, `prerequisite`) on any wildlife entry; phase is `M/A/E` for `scout_wildlife` and `install_wildlife_control`, `*` for `get_wildlife_status`. `availableToolsForState` (registry.ts, line 1092) therefore exposes them in every phase they declare.
- **Engine mutation.** None at profile level; the constants are read by `wildlifePressure`, `wildlifeVulnerableOnDay`, `wildlifeFieldFactor`, `installWildlifeControl`, `wildlifeObservation` and the observation projections.
- **Persisted state and invariants.** Profile constants are not persisted. The derived `field.wildlife` seam is validated by `assertStateInvariants` → `assertCropAnimalCareState`.
- **Observation / alert.** `wildlifeFlockPhase` publishes the seasonal phase (`arriving`/`peak`/`leaving`/`absent`) with the profile's own vulnerable window.
- **Ledger / NAV.** No direct settlement at this stage; the cap and crop value feed the damage and threshold helpers.

## Notes

- The `0.18` cap is a per-day aggregate damage cap, not a season-long cap; the profile's own maximum daily contribution at pressure 1.0 is 0.03. See [stage-03-threshold-floor.md](stage-03-threshold-floor.md) and [stage-08-profit-invariants.md](stage-08-profit-invariants.md) for the economic consequence.
- The `goose` seasonal band would remain positive until day 210, but `wildlifePressure` and `wildlifeVulnerableOnDay` both gate on `0–150` first, so the effective window is genuinely 0–150. This reported caveat is not a live defect.
