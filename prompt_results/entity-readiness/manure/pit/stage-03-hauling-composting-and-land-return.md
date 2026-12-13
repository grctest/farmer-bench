# Stage 3 - Hauling, composting and land return

**Verdict: Partially functional.**
**Evidence class: source-verified.** No runtime probe was performed.

## Question

Do `haulManure`, `buildCompostPile`, `turnCompost` (3 turns, 60 cure days, 55% finished share) and `applyFinishedCompost` move mass from the facility to a field and debit inventory/cash once?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| Public tool/action | `manage_manure action=haul|sell|pile|turn|apply` (`src/farmbench/tools/registry/manure-storage.ts:175-279`). |
| Schema | Generated fallback narrowed by description (MNP-PIT-01): the description names facility, windrow, compost, manure, apply, haul, sell but not `kg`, `distanceKm`, `feedstockKg` or `fieldId`. |
| Handler | `haulManure` (`manure-storage.ts:746-858`), `buildCompostPile` (`:861-932`), `turnCompost` (`:935-981`), `applyFinishedCompost` (`:984-1152`). |
| Mass source | Stored facility level is authoritative (`kg > facility.levelKg` -> `INSUFFICIENT_INVENTORY`, `:768-770`, `:880-882`); the herd pool is drawn only for what it holds (`:801-810`, `:897-906`), and `drawManureFromStorage` records the outflow in the mass ledger (`:471-505`). |
| Haul | Per-year cap `MAX_MANURE_HAULS = 24` (`:777-780`); freight `freightCostCents(distanceKm, loads)`; optional sale at one catalog/provisional price; a sold lot is minted with zero book value and `saleSettled: true` so the bulk-sale outlet cannot pay twice (`:819-847`). |
| Compost | Feedstock drawn from storage; finished `floor(feedstock x 0.55)`, lost the remainder (`:920-921`); turns require a 7-day interval (`:949-953`); cure requires `turnCount >= 3` and age >= 60 days on the Night path, which also charges accumulated labour (`:645-675`). |
| Land return | `applyFinishedCompost` requires a cured windrow, applies `applySoilAmendment(state, fieldId, 'compost', clock)` (`:1005`), then `manureSetbackCheck`, a field-local winter assessment, and `calculateManureNutrients` scaled by efficacy into `applyNutrients` (`:1010-1128`); the windrow is removed and its mass retained in the ledger. |
| Ledger / NAV | Haul pays freight net of revenue; amendment cost is charged by `applySoilAmendment`; cure labour posts to `labor`. |
| Exact symbols | `haulManure`, `buildCompostPile`, `turnCompost`, `applyFinishedCompost`, `COMPOST_TURNS_REQUIRED`, `COMPOST_CURE_DAYS`, `COMPOST_FINISHED_SHARE`, `MANURE_KG_PER_LOAD`. |

## Trace

1. Each action validates the facility/windrow and draws from stored mass, never minting it.
2. Hauls are capped per year and can only pay the sale price supplied by the tool's catalog lookup.
3. Compost feedstock becomes a windrow with documented shrink; turning is rate-limited; curing is a seeded Night transition that also pays labour.
4. Application consumes the windrow, runs the amendment cost path and both manure gates, and writes scaled nutrients to soil.

## What holds

- Mass is drawn from the facility, not duplicated from the herd pool.
- Sold manure lots cannot be double-sold.
- Compost application honours setbacks and winter rules.
- Shrink is recorded and reconciled.

## Gaps

- **Provider schema cannot express the actions' required args** (MNP-PIT-01).
- **Turn labour is not charged at turn time** and is deferred to cure; an uncured windrow keeps the hours uncharged, and the same hours are charged as owner-hour capacity (MNP-PIT-03).
- Compost application requires a field but the provider schema does not admit `fieldId` for `manage_manure`, so the defect in MNP-PIT-01 directly blocks land return for a native caller.

## Finding links

MNP-PIT-01 (High), MNP-PIT-03 (Medium).
