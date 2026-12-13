# Stage 1 - Identity and profile

Verdict: **Fully functional** (source-verified). Runtime not re-probed.

## Evidence matrix

| Gate | Requirement | Source reality | Evidence |
|---|---|---|---|
| Profile | `deer` loaded with the published band | `{ crops: [corn, soybean, alfalfa, wheat], peakDay: 210, spreadDays: 150, vulnerableFromDay: 0, vulnerableToDay: 365, damagePerAnimalDay: 0.045 }` | `src/farmbench/engine/wildlife.ts#WILDLIFE_PROFILES` (34-45) |
| Damage cap | `MAX_WILDLIFE_DAMAGE_SHARE` | **0.18**, documented as just under the 0.185 sum of per-species bands | `wildlife.ts#MAX_WILDLIFE_DAMAGE_SHARE` (154) |
| Crop value | `WILDLIFE_CROP_VALUE_CENTS_PER_ACRE` | `100_000` | `wildlife.ts` (157) |
| Catalogue | Control rows published | `wildlifeControlCatalogue` maps every control with targets, cost, efficacy, persistence, habituation | `wildlife.ts#wildlifeControlCatalogue` (173-192) |
| Observation caps | State-derived, bounded | 12 observations/field, 30-day staleness, 4 controls/field | `wildlife.ts` (139-148) |
| Typed ids | Published-id guards | `isWildlifeId`, `isWildlifeControlId` | `wildlife.ts` (160-171) |

## Trace

- Identity is one key of `WILDLIFE_PROFILES`; `WILDLIFE_IDS` preserves insertion order as the deterministic draw order (`wildlife.ts` 91-93).
- The prompt's identity line says `MAX_WILDLIFE_DAMAGE_SHARE = 0.4`. Current source is 0.18 and `lat.md/precision-agronomy.md` also documents 0.18. The prompt figure is stale; source is authoritative. Recorded in [verification.md](verification.md).

## Findings

None.
