# Stage 3 - Hauling, composting and land return

## Verdict: partially functional

Hauling, pile-building, turning and finished-compost application are all live
and move real mass, but the compost application path has two exploitable
defects (same-day nutrient mint, unsupported-species silent loss) and a weaker
gate set than `apply_manure`.

## Evidence matrix

| Gate | Tool/action | Availability | Handler | Engine mutation | Caller | Persist / invariant | Observation | Ledger | Source | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Executed | `manage_manure action:haul/sell` | M/A/E | `haulManure` | draws pool + facility; caps 24 hauls/year | tool | `ManureHaulRecord`; `MAX_MANURE_HAULS` invariant | status `haulsThisYear` | freight debit + optional revenue; settled zero-value lot | `manure-storage.ts:742-853`; `manure-storage.ts:174-214` | source-verified |
| Executed | `manage_manure action:pile` | M/A/E; owner-hour gate | `buildCompostPile` | draws feedstock into windrow | tool | `MAX_COMPOST_WINDROWS`; windrow ledger | `manure:turn_due` | none (cost 0) | `manure-storage.ts:856-924` | source-verified |
| Executed | `manage_manure action:turn` | M/A/E; >= 7 days since last turn | `turnCompost` | increments `turnCount`, books turn labour | tool | `COMPOST_TURNS_REQUIRED = 3` | turn-due alert | no cash at turn | `manure-storage.ts:927-973` | source-verified |
| Executed | `manage_manure action:apply` | M/A/E | `applyFinishedCompost` -> `applySoilAmendment` | cures check; setback/winter flags; applies N/P/K | tool | removes windrow; `COMPOST_FINISHED_SHARE = 0.55` | cured alert | amendment cash `4200 ¢/ac` via `applySoilAmendment` | `manure-storage.ts:976-1111`; `soil-amendments.ts:221-376` | source-verified |
| Effective | same | requires `cured` | `advanceManureStorageNight` cure transition | `turnCount >= 3 && age >= 60` sets `cured` and charges cure labour | Night (finance) | `COMPOST_CURE_DAYS = 60` | `manure:cured` | cure labour cost to `labor` | `manure-storage.ts:625-676,102-108` | source-verified |

## Trace

- `haulManure` requires `kg <= facility.levelKg` and `kg <= herdManureKg`, removes from both, and mints a `saleSettled` zero-book-value lot that `sell_bulk_lot` retires without a second credit (`registry/manure.ts:59-85`). No double-pay path was found.
- `applyFinishedCompost` calls `applySoilAmendment(state, fieldId, 'compost', clock)` with no options, so it charges cash per acre; the same-day idempotent branch in `applySoilAmendment` returns `costCents: 0` while `applyFinishedCompost` still credits the second windrow's nutrients and deletes it -> SP-01 (High, nutrient mint).
- A feedstock species with no manure profile (e.g. `sheep`) makes `calculateManureNutrients` return null: no nutrients settle, but the amendment cash is still charged and the windrow is removed -> SP-02 (Medium).
- Compost setbacks ignore unknown field distances and derive winter applicability from `manureStorageAnimalUnits` rather than `effectiveAnimalUnits`, so the same manure is gated more weakly through compost than through `apply_manure` -> SP-03 (Medium).
