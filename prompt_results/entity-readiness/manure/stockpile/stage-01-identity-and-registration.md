# Stage 1 - Identity and registration

**Verdict: Fully functional.**
**Evidence class: source-verified.** No runtime probe was performed.

## Question

Is `stockpile` a priced kind (8,000c overflow fine, 0.4c/kg), bounded at 12 facilities, exposed from state?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| Public tool/action | `manage_manure action=register/status` (`src/farmbench/tools/registry/manure-storage.ts:85-286`), `get_mmp_status` (`tools/registry/compliance.ts:778`), `get_waste_status` (`tools/registry/operations.ts:71`). |
| Schema | Generated fallback (MNP-STK-01); read tools narrowed. |
| Availability | No predicate; `manage_manure` `M/A/E`, status tools `*`. |
| Kind table | `MANURE_STORAGE_KINDS.stockpile = { label: 'Solid stockpile', overflowFineCents: 8_000 }` (`src/farmbench/engine/manure-storage.ts:89-93`). |
| Cost table | `MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY.stockpile = 0.4` (`:317-323`); `manureFacilityRegistrationCostCents` (`:326-339`). |
| Bounds | `MAX_MANURE_FACILITIES = 12` (`:110`; enforced `:363`; invariant `state/manure-invariants.ts:344`). |
| Handler | `registerManureFacility` (`:342-390`): validation, `ALREADY_CONTAINED`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`, balanced posting (`:251-297`). |
| Persisted state | `ManureFacilityRecord` (`:117-123`), `ManureStorageState` (`:173-178`). |
| Observation / alert | Status (`registry/manure-storage.ts:124-173`), observation (`observe.ts:3227-3265`), `manureAlerts` (`manure-storage.ts:1168-1279`). |
| Ledger / NAV | `storage` debit / `cash` credit; NAV `cost x condition` (`scoring-nav-helpers.ts:58-70`). |
| Exact symbols | `MANURE_STORAGE_KINDS`, `MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY`, `registerManureFacility`, `MAX_MANURE_FACILITIES`. |

## Trace

1. The action validates kind and capacity, then calls the engine (`manure-storage.ts:99-111`).
2. The engine prices `capacity x 0.4`, checks cash, posts once, appends the record.
3. Status/observation/alerts derive from the record; NAV prices it by condition.

## What holds

- Priced, once, bounded; state-derived readouts; specific refusals.

## Gaps

- Schema cannot express `kind`/`capacityKg` (MNP-STK-01).
- Prompt three-table premise stale (MNP-STK-05).

## Finding links

MNP-STK-01 (High), MNP-STK-05 (Low).
