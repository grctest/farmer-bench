# Stage 3 — Hauling, composting and land return

**Verdict: Fully functional** (all mechanics have live callers; profitability not established).

Evidence frame: seed `1`, `standard`, default opening scenario, 365-day horizon (recorded, not executed). All rows **source-verified**.

## Evidence matrix

| Gate | Requirement | Source symbol / line | Class | Result |
|---|---|---|---|---|
| Exposed | one `manage_manure` tool, actions `haul|sell|pile|turn|apply` | `tools/registry/manure-storage.ts#manureStorageToolEntries :120-372`; per-action required clauses `:148-174` | source-verified | Pass |
| Exposed | `COMPOST_TURNS_REQUIRED = 3`, `COMPOST_CURE_DAYS = 60`, `COMPOST_FINISHED_SHARE = 0.55` | `manure-storage.ts:102-104` | source-verified | Pass |
| Reachable | stored mass, cash, owner hours, field exist | `haulManure :764-786` (integer kg, inventory, freight cash), `buildCompostPile :876-885`, `manureOwnerHourGate :76-98`, `applyFinishedCompost :997-999` | source-verified | Pass |
| Executed | handlers mutate state synchronously | `haulManure :802-858`, `buildCompostPile :898-933`, `turnCompost :955-981`, `applyFinishedCompost :1006-1152` | source-verified | Pass |
| Effective | mass moves facility → field/inventory | `removeManureFromPool :404-440`, `drawManureFromStorage :472-506`, `applyNutrients` at `manure-storage.ts:1127`, `soil-amendments.ts#applySoilAmendment :222` | source-verified | Pass |
| Effective | debit inventory/cash once | `haulManure` mints `saleSettled: true` lot (`:820-848`) and `sell_bulk_lot` retires it with zero second credit (`tools/registry/manure.ts:66-88`) | source-verified | Pass |
| Effective | compost cure is Night-driven | `advanceManureStorageNight :626-677` sets `cured` after 3 turns and 60 days, books `COMPOST_CURE_LABOUR_HOURS` once | source-verified | Pass |
| Durable | haul cap and id uniqueness | `MAX_MANURE_HAULS = 24` per year (`:113`, `:733-740`, `:778-781`); windrow ids from cumulative feedstock ledger + suffix (`:887-896`) | source-verified | Pass |
| Durable | invariants | `manure-invariants.ts#assertManureStorageMassConservation :322-375`, `invariants-extra.ts#assertManureStorageState :1376-1424` | source-verified | Pass |
| Observable | cured/turn-due alerts | `manureAlerts :1245-1267` emits `manure:cured:*` and `manure:turn_due:*` with `manage_manure` | source-verified | Pass |

## Complete trace

- **Public tool / schema:** `manage_manure` (`field_work`, `M/A/E`, closed schema declaring `facilityId`, `kind`, `capacityKg`, `kg` (integer ≥1), `distanceKm`, `feedstockKg`, `windrowId`, `fieldId`, `action|verb`). `sell_bulk_lot` (`markets`, `M/A/E`) retires settled manure lots.
- **Registration / availability:** `tools/registry.ts:166`; no hidden domain gate.
- **Handler → engine mutation:** `haul` → `haulManure` (freight via `freightCostCents`, sale price from catalog/provisional, mass drawn from pool and facility, one ledger post, one `HAUL-*` record, optional `saleSettled` lot). `pile` → `buildCompostPile` (draws feedstock, stamps species and `finishedKg = floor(feedstockKg × 0.55)`, `lostKg`). `turn` → `turnCompost` (enforces ≥7-day interval, increments `turnCount`, books 1.5 owner hours). `apply` → `applyFinishedCompost` (requires `cured`, calls `applySoilAmendment`, gates setbacks/winter, scales N/P/K by efficacy, writes `applyNutrients`, removes the windrow).
- **Scheduler / Night caller:** `advanceManureStorageNight` from `finance-system.ts:186` cures windrows and charges cure labour at Night.
- **Persisted state / invariants:** `manureStorage.hauls/windrows/massLedger/facilities`, `extendedSystems.compliance.violations`, `inventory`; invariants at `manure-invariants.ts:322-375` and `invariants-extra.ts:1376-1424`.
- **Observation / alert:** `manage_manure action=status` reports `haulsThisYear`, `ha_limit`, windrow state and `turnDue`; `manureAlerts` feeds `buildObservation`.
- **Ledger / NAV settlement:** haul posts `storage`/`cash` (and sale revenue once), compost cure posts `labor`/`cash`, amendment posts the published compost cost through `applySoilAmendment`; settled lots carry `saleSettled` so `sell_bulk_lot` cannot double-credit. Compost nutrients change soil N/P/K, which `environmentalQualityBreakdown` prices at NAV.

## Notes

- `applyFinishedCompost` treats unknown setback distances as a breach (`:1054-1064`) even though `manureSetbackCheck` itself defaults them to compliant; an intentional fail-closed layer.
- `COMPOST_FINISHED_SHARE` is applied at pile construction (`finishedKg`, `lostKg`) and the lost mass is reconciled in the ledger.

## Regression scenarios

- Positive: pile 1,000 kg, turn three times ≥7 days apart, advance ≥60 Night days, `apply` to a field → one amendment charge, soil N/P/K increased by the scaled profile, windrow removed, mass ledger conserved.
- Negative: applying an uncured windrow returns `NOT_READY` with no amendment charge; a second `sell_bulk_lot` on a `saleSettled` lot returns `ALREADY_SETTLED` with zero cash movement; a 25th haul in one year returns `RECORD_CAP_EXCEEDED`.
