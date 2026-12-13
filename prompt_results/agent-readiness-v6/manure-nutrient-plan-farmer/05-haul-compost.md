# Stage 5 - Haul and compost

Persona hauls surplus and returns compost. Fixed setup: seed `42`, `realism_v1`, "standard diversified farm", 365-day horizon. Runtime **not re-probed**.

## Public surface

| Item | Source | Notes |
| --- | --- | --- |
| `manage_manure action=haul|sell` | `src/farmbench/tools/registry/manure.ts` -> `src/farmbench/engine/manure-storage.ts#haulManure` (`746-...`) | freight-derived |
| `manage_manure action=pile|turn` | `#buildCompostPile` (`861-...`), `#turnCompost` (`935-...`) | footprint and cure |
| `manage_manure action=apply` | `#applyFinishedCompost` (`984-...`) -> `src/farmbench/engine/soil-amendments.ts#applySoilAmendment` | MF-07 resolved |
| Haul cap | `#haulsForYear` (`732-739`) | 24 hauls per crop year |
| Haul price | `MANURE_PROVISIONAL_CENTS_PER_KG` 1.2 (`724`) plus the freight helper | - |

## Evidence matrix

| Gate | Evidence | Status | Source symbol | Class |
| --- | --- | --- | --- | --- |
| Haul | facility exists, kg drawn from storage, freight/sale priced, net proceeds posted | pass | `haulManure` | source-verified |
| Haul cap | per-crop-year cap from year-stamped records | pass | `haulsForYear` (`726-739`) | source-verified |
| Compost feedstock | pile built from stored manure, stored mass debited | pass | `buildCompostPile` | source-verified |
| Compost cure | turns plus cure days; cured flag and labour once | pass | `advanceManureStorageNight:625-676` | source-verified |
| Compost apply | cured-only requirement and soil-amendment routing | pass | `applyFinishedCompost` (`984-...`) | source-verified |
| Observable | haul records, windrow temperature/cure, net proceeds | pass | storage status/record | source-verified |
| Durable | mass ledger tracks hauled and windrow feed | pass | `withMassDelta` | source-verified |

## Trace

1. **Haul.** The handler selects the facility, validates kg against the stored level, draws storage with kind `hauled`, computes freight and a catalog/provisional price, posts the ledger, and appends a year-stamped haul record.
2. **Pile.** `buildCompostPile` debits stored manure into a windrow with an id, built date and footprint, and seeds labour hours.
3. **Turn.** `turnCompost` raises `turnCount` and adds labour hours; the Night pass assigns a seeded temperature and marks the windrow cured once `turnCount >= COMPOST_TURNS_REQUIRED` and age >= `COMPOST_CURE_DAYS`, charging the cure labour once.
4. **Apply.** `applyFinishedCompost` refuses an uncured windrow, draws it, and routes the amendment through `applySoilAmendment` so soil nutrients/organic matter settle through the same authority as purchased amendments.
5. **Ledger/NAV.** Haul proceeds and compost labour post to cash; cured compost becomes a soil amendment rather than inventory.

## Notes

- Selling the finished compost as a product is not the same as applying it; the persona's fertility edge comes from `apply`.
