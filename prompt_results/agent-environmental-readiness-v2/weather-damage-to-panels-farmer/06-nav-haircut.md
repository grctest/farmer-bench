# 06 — NAV haircut

## Scope

Does structure damage actually lower asset value and NAV, or is it cosmetic?

## What the docs promise

`lat.md/enterprise-economics.md` and `lat.md/events-markets.md` describe NAV as
the single score, with a holding mark and a forced-liquidation mark, and say the
energy structure is recorded so "NAV and forced-liquidation haircuts apply".

## Source evidence (`source-verified`)

- `src/farmbench/engine/machinery.ts#applyStructureConditionWrite` (line 527)
  recomputes `resaleValueCents = round(basis * condition / 100)` and stamps
  `fullResaleValueCents`; `assetFullConditionValueCents` (line 479) derives the
  basis from `fullResaleValueCents`/`fullConditionValueCents`, else
  `resaleValueCents * 100 / condition`.
- `applyStructureWeatherDamage` (infrastructure-assets.ts:1495) calls
  `applyStructureConditionWrite` and accumulates `writeDownCents` =
  `oldResale − newResale`, then records a `STRUCTURE_STORM_DAMAGE` notice.
- `src/farmbench/engine/scoring.ts#structureWriteDownCents` (line 467) computes
  `resale − full`; `environmentalQualityBreakdown` sums it into
  `structureConditionCents` and `totalCents`; `computeNav` adds it to the NAV
  breakdown (so the haircut is inside the scored idea, not a display field).
- `applyInfrastructureServiceDerates` (infrastructure-service.ts) feeds damaged
  condition into `infrastructureServiceFactor` / `fieldInfrastructureServiceFactor`.

## Runtime probe (`runtime-probed`)

Seed `1`, solar conversion on `F-001` (state with injected cash), then one
high-severity hail day (`day 200`, swath 0.706):

- `STRUCTURE_STORM_DAMAGE` write-down: **12,370,952 cents** across 6 base
  structures + `ENERGY-0-1`;
- `navFor(state, 'holding')` before `4,131,080` → after `−8,233,252`
  (delta `−12,364,332`; the small remainder is the other NAV buckets);
- `ENERGY-0-1` resale `21,600,000 → 12,960,000`, `condition 100 → 60`.

Seed `2` passive event year (no agronomy): opening NAV `22,137,700` → closing
`10,283,200`, all six starting structures at condition 0.

## Status

- Evidence class: `source-verified` + `runtime-probed`.
- Outcome: **Works — the haircut is real, not cosmetic.**

## Gaps and fixes

1. **Starting structures lack `fullResaleValueCents`.** The first damage stamp
   derives the basis from `resale * 100 / condition`; that is correct only if the
   opening resale was condition-scaled (it is in `buildStartingState`). Stamp the
   basis at scenario construction so the NAV write-down is exact from the first
   event and does not depend on rounding.
2. **No `lastStormDamageEventId` on structures.** `applyFloodAssetExposure`
   guards against replay with `lastFloodDamageEventId`; the storm path has no
   equivalent, so a re-run of a tick that re-triggers the same event id can apply
   the damage again. Add the same once-per-event guard.
3. **The observation's `infrastructure.structures` does not publish
   `capacityFactor`/energy linkage**, so the NAV story for panels is visible only
   via `get_structure_status`. Add the derived field.

