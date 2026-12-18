# Stage 10 - Byproducts and manure

**Verdict: fail.** The dog accrues 0.5 kg/day of manure and the state/invariants handle it, but the only removal tool, `manage_livestock action=remove_manure`, throws a `TypeError` for the species (harness error, **GD-12**), and the manure can never re-enter the nutrient cycle (`apply_manure` and compost both return `UNSUPPORTED`, **GD-21**).

## What the brief expects

- 0.5 kg/day manure persisted; it can re-enter the nutrient cycle with the same setback and once-only credit rules as other livestock manure, or is explicitly and safely excluded.
- A species with no product still has a consistent mass balance (feed in, manure out).
- `assertStateInvariants` catches negative or duplicated manure stock.

## What the source does

- **Accrual:** `src/farmbench/engine/livestock.ts#updateLivestock` adds `head * (daily_manure_kg_per_head / 4)` each tick = 0.5 kg/head/day. `HerdState.manureKg` is persisted.
- **Invariants:** `state/invariants-livestock.ts#assertLivestock` rejects non-finite or negative `manureKg`. Manure storage mass conservation (`manure-invariants.ts#assertManureStorageMassConservation`) is opt-in and reconciles the herd pool with facilities.
- **Storage:** `manure-storage.ts#calibratedSpecies` maps `guardian_dog` to the `guardian_dog` baseline (0.5 kg/day), so `herdManureKg`, facility fill and the mass ledger can include dog manure.
- **Removal tool crashes:** `registry-livestock.ts#removeManureLivestock` calls `grazing.ts#manureHandlingEconomics` -> `#penManureKgPerDay` -> `DAILY_MANURE_KG_PER_HEAD['guardian_dog']`, which is **undefined**, and the helper throws `TypeError('species guardian_dog has no manure rate')`. `src/farmbench/tools/tool-codes.ts#classifyToolError` maps an unexpected `TypeError` to `HARNESS_ERROR` with `harness: true`.
- **No nutrient re-entry:** `manure-application.ts#MANURE_PROFILE_BY_SPECIES` has no dog entry, so `#manureProfileIdForSpecies` returns `null` and `#calculateManureNutrients` returns `null`; the `apply_manure` tool returns `UNSUPPORTED`. `manure-storage.ts#applyFinishedCompost` also returns `UNSUPPORTED` for dog feedstock.
- **Mass balance:** manure accrues from head count regardless of actual feed consumed, so "feed in -> manure out" is not strictly conserved (engine-wide simplification, not dog-specific).

## Trace

| Step | Public surface | Registration / availability | Handler | Engine mutation | Persisted state | Observation | Ledger / NAV | Evidence |
|---|---|---|---|---|---|---|---|---|
| Accrual | - | every tick | `updateLivestock` | `manureKg += 0.125/head/tick` | `HerdState.manureKg` | herd readouts | none | source-verified |
| Remove | `manage_livestock action=remove_manure` | order 81 | `#removeManureLivestock` | **throws before mutation** | none committed | `HARNESS_ERROR` | none | source-verified |
| Store | `manage_manure` | manure-storage group | `registerManureFacility`, `advanceManureStorageNight` | facility level, mass ledger | manure storage seam | `manureAlerts` | storage cost | source-verified |
| Apply | `apply_manure` | order 19 | manure tool | none (UNSUPPORTED) | none | `UNSUPPORTED` | none | source-verified |
| Compost | `manage_manure` apply finished compost | manure-storage group | `#applyFinishedCompost` | none (UNSUPPORTED) | windrow preserved | `UNSUPPORTED` | none | source-verified |

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Manure accrues at 0.5 kg/day | source-verified | `livestock-tick.ts:1650`, `updateLivestock` |
| Negative manure fails invariants | source-verified | `invariants-livestock.ts:538-545` |
| Storage baseline maps the dog | source-verified | `manure-storage.ts#calibratedSpecies` |
| `remove_manure` throws for the dog | source-verified | `grazing.ts#DAILY_MANURE_KG_PER_HEAD`, `#penManureKgPerDay` |
| TypeError becomes HARNESS_ERROR | source-verified | `tool-codes.ts#classifyToolError` |
| Dog manure cannot be applied as nutrients | source-verified | `manure-application.ts#MANURE_PROFILE_BY_SPECIES`, `#calculateManureNutrients` |
| Compost of dog feedstock is refused | source-verified | `manure-storage.ts#applyFinishedCompost` |

## Findings

- **GD-12 (Critical):** `remove_manure` on a guardian dog is a harness fault.
- **GD-21 (Medium):** no nutrient-cycle re-entry and no documented exclusion; the manure can only sit, fill storage or be removed (if removal worked).
- **Low:** manure accrues independent of consumed feed.
