# 8. Beneficial and wildlife interaction

## Scope

Verify the live beneficials/wildlife paths interact with the same pressure, and that the documented `beneficialFieldFactor` scouting helper is advisory, not settlement.

## Evidence matrix

| Check | Source symbol | Evidence | Result |
|---|---|---|---|
| Live beneficial suppression | `beneficials.ts#beneficialSuppression` (line 489), `#cropRelevantBeneficialSuppression` (464) | source-verified | reads active releases, matches `targetPestIds`, floors efficacy at `MIN_SUPPRESSION` (0.4) |
| Wired into settlement | `agronomy.ts#fieldPestSuppression` (870) → `fieldPestQuality` | source-verified | applied as `beneficialFactor` inside quality |
| Beneficial targets for waterhemp | `BENEFICIAL_PROFILES` (beneficials.ts:22) | source-verified | only insects (`soybean_aphid`, `corn_rootworm`, `two_spotted_spider_mite`); no weed target → factor 1 for waterhemp |
| Scouting helper is advisory | `beneficials.ts#beneficialFieldFactor` (412) called from `field-work.ts#scout_field` | source-verified | used for the scout readout only, not for settlement (settlement uses `cropRelevantBeneficialSuppression` via `fieldPestSuppression`) |
| Wildlife live factor | `wildlife.ts#wildlifeFieldFactor` (line 595) | source-verified | returns 1 without `field.wildlife`; otherwise seeded pressure × damage, bounded at `MAX_WILDLIFE_DAMAGE_SHARE` |
| Wildlife wired into settlement | `agronomy.ts#fieldPestQuality` `wildlifeFactor` argument | source-verified | multiplicative on `pestQ` |
| Wildlife floor | `wildlife.ts#economicThresholdForSpecies` → `pests.ts#economicThresholdPressure` | source-verified | live economic threshold floor |

## Trace

- **Reachable:** beneficial releases only require an active record and a target guild; wildlife requires a scouted/installed seam.
- **Executed:** both factors are applied daily inside `fieldPestQuality`.
- **Effective:** wildlife lowers quality when active; beneficials have no effect on waterhemp because no profile targets it.
- **Observable:** `activeBeneficialReleaseView` in `scout_field`; `beat`/`wildlifeAlerts` in observation.

## Status

- Evidence class: `source-verified`
- Outcome: **partially wired** — wildlife live; beneficial seam exists but is inert for waterhemp
- Related finding: F-02
