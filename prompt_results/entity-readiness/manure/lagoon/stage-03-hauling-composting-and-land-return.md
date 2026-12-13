# Stage 3 - Hauling, composting and land return

**Verdict: Partially functional.**
**Evidence class: source-verified.** No runtime probe was performed.

## Question

Do haul, compost (3 turns, 60 cure days, 55% finished), turn and apply move lagoon mass to a field and debit inventory/cash once?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| Public tool/action | `manage_manure action=haul|sell|pile|turn|apply` (`src/farmbench/tools/registry/manure-storage.ts:175-279`). |
| Schema | Generated fallback narrowed by the description; `kg`, `distanceKm`, `feedstockKg`, `fieldId` are not named (MNP-LAG-01). |
| Haul | `haulManure` (`manure-storage.ts:746-858`): stored level is authoritative (`:768-770`), per-year cap 24 (`:777-780`), freight from payload loads, optional sale at the catalog/provisional price, zero-book-value settled lot (`:819-847`). |
| Compost | `buildCompostPile` (`:861-932`), `turnCompost` (`:935-981`, 7-day interval, 3 required), cure on Night (`:645-675`, 60 days, `floor(x0.55)` finished). |
| Land return | `applyFinishedCompost` (`:984-1152`) requires a cured windrow, runs `applySoilAmendment('compost')`, `manureSetbackCheck`, winter assessment and `calculateManureNutrients` scaled into `applyNutrients`. |
| Mass | `drawManureFromStorage` records each outflow in the mass ledger (`:471-505`); herd pool drawn only for what it holds. |
| Ledger / NAV | Freight net of revenue; amendment cost; cure labour to `labor`. |
| Exact symbols | `haulManure`, `buildCompostPile`, `turnCompost`, `applyFinishedCompost`, `COMPOST_TURNS_REQUIRED`, `COMPOST_CURE_DAYS`, `COMPOST_FINISHED_SHARE`. |

## Trace

1. Each action validates the lagoon/windrow and draws stored mass.
2. Hauls are capped per year and priced by the tool's catalog lookup.
3. Windrows carry documented shrink; curing is seeded and charges labour.
4. Application consumes the windrow, pays the amendment cost and writes gated nutrients.

## What holds

- No mass duplication between pool and facility.
- Sold lots cannot be double-sold.
- Setback/winter gates apply to compost.
- Shrink is recorded.

## Gaps

- Provider schema blocks register/haul/pile/apply for a native caller (MNP-LAG-01).
- Turn labour deferred and double-counted (MNP-LAG-03).

## Finding links

MNP-LAG-01 (High), MNP-LAG-03 (Medium).
