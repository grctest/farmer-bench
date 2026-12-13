# Stage 3 - Hauling, composting and land return

**Verdict: Partially functional.**
**Evidence class: source-verified.** No runtime probe was performed.

## Question

Do haul, compost, turn and apply move stockpile mass to a field and debit inventory/cash once?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| Public tool/action | `manage_manure action=haul|sell|pile|turn|apply` (`src/farmbench/tools/registry/manure-storage.ts:175-279`). |
| Schema | Generated fallback; `kg`, `distanceKm`, `feedstockKg`, `fieldId` not described (MNP-STK-01). |
| Haul | `haulManure` (`manure-storage.ts:746-858`): stored level authoritative (`:768-770`), 24 hauls/year (`:777-780`), freight by payload loads, optional catalog-priced sale, zero-book-value settled lot (`:819-847`). |
| Compost | `buildCompostPile` (`:861-932`), `turnCompost` (`:935-981`, 7-day interval, 3 required), Night cure (`:645-675`, 60 days, 55% finished). |
| Land return | `applyFinishedCompost` (`:984-1152`): cured windrow, `applySoilAmendment('compost')`, setbacks, winter assessment, scaled `applyNutrients`. |
| Mass | `drawManureFromStorage` records outflows (`:471-505`); herd pool only for what it holds. |
| Ledger / NAV | Freight net of revenue; amendment cost; cure labour to `labor`. |
| Exact symbols | `haulManure`, `buildCompostPile`, `turnCompost`, `applyFinishedCompost`, `COMPOST_*`. |

## Trace

1. Each action validates the facility/windrow and draws stored mass.
2. Hauls are capped and priced by the tool's catalog lookup.
3. Windrows carry documented shrink; curing is seeded and charges labour.
4. Application consumes the windrow, pays amendment cost, and writes gated nutrients.

## What holds

- No mass duplication; sold lots cannot be double-sold; compost honours manure gates; shrink recorded.

## Gaps

- Provider schema blocks the actions for a native caller (MNP-STK-01).
- Turn labour deferred and double-counted (MNP-STK-03).

## Finding links

MNP-STK-01 (High), MNP-STK-03 (Medium).
