# 06 — Stand value

Stage goal: trace `growingCropValueCents` and `computeNav` against persisted population,
seed quality, establishment and stress; verify thin stands are valued and a queued/proposed
order is not valued as a completed stand.

## Stage verdict

**Functional for valuation; observation of the value is partial** (source-verified). A
persisted stand's value reflects `yieldPotentialPerAcre` (which bakes in population factor,
seed quality, planting fitness and, on the whole-field path only, the seedbed factor) ×
cumulative quality × progress. Zoned stands are valued by `zoneCropValues` and included in
NAV. `get_field_status` does not expose a stand's dollar value; zone rows expose only
`yieldPotentialPct`. A queued/proposed ticket creates no stand and is not valued.

## Evidence matrix

| Gate | Public surface (schema) | Registration / availability | Handler | Engine read | Scheduler/Night | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Growing stand value | internal | — | `growingCropValueCents(stand, acres)` | `stage !== failed`; `progress = min(1, gddAccrued/gddTarget)`; `biologicalYield = stand.biologicalYieldPerAcre ?? yieldPotentialPerAcre × cumulativeQuality × progress`; `value = round(bioYield × acres × (refPrice − harvestCost))` | — | reads `cropStand` | — | feeds NAV | `crop-valuation.ts:42` | source-verified |
| Thin-stand value | — | — | `yieldPotentialPerAcre` includes `populationFactor` at stand creation | zoned: `populationResponse(popFactor)` | — | stand's `yieldPotentialPerAcre` | — | proportional | `crop-zones.ts:503`; `crop-completion.ts:785` | source-verified |
| NAV (whole-field & zone) | `get_nav` | scoring | `computeNav` `cropAssetValues` → `zoneCropValues` first, else `field.cropStand` | sums zone growing/perennial values and field stands | — | — | breakdown per field/zone | terminal score | `scoring.ts:1141`; `realism/zone-nav.ts` | source-verified |
| Zone valuation quality | — | — | `zoneCropValues` multiplies `growingCropValueCents` by grid `qDayByZone` factor | — | — | — | — | NAV | `realism/zone-nav.ts` | source-verified |
| Queued/proposed not valued | — | — | no stand is created until `ZONE_COMPLETE` commit | `field.cropStand` / `zone.cropStand` undefined | commit only on completion | — | — | excluded from NAV | `crop-zone-commit.ts:1115`; `crop-valuation.ts:42` | source-verified |
| Stand value disclosed | `get_field_status` | `observability.ts:504` | reads `cropStand` | — | — | — | no dollar value; zone row exposes `yieldPotentialPct`; stand emergence reads null on zoned | — | `observability.ts:562-575`, `:715-730` | source-verified |

## Gate summary

| Gate | Result |
|---|---|
| Exposed | yes via `get_nav` (indirect) |
| Reachable | yes |
| Executed | yes — zone and field stands both valued |
| Effective | yes — population quality and stress flow into value; whole-field seedbed factor does not exist for zones (F-SP-04) |
| Observable & recoverable | partial — value is not itemized per stand in `get_field_status`; yields only |
| Settled & durable | yes — value recomputed from persisted stand each read |
| Repeatable & economical | yes — value survives ticks; a queued order is excluded |

## Findings touched

- F-SP-04 (a zoned stand cannot carry the seedbed/downforce terms that would change its value)
- F-SP-05 (zone rows do not publish population or emerged counts, so thin-stand value is not explainable)

## Post-remediation status (2026-12-31)

**Functional.** F-SP-04: a zoned stand now carries the establishment factor
(seedbed/down-force and plate/meter/tender setup), so its `yieldPotentialPerAcre` and NAV
reflect the persona's tuning. F-SP-05: `get_field_status` publishes a zone-stand roll-up
so thin-stand value is explainable. Verified in
`tests/unit/agent-readiness-v6-seedbed-plant-population-farmer.test.ts`.
