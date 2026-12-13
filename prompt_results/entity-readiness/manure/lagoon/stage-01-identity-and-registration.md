# Stage 1 - Identity and registration

**Verdict: Fully functional.**
**Evidence class: source-verified.** No runtime probe was performed.

## Question

Is `lagoon` a priced storage kind with an 18,000c overflow fine and 0.8c/kg registration cost, bounded at 12 facilities, exposed from state?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| Public tool/action | `manage_manure action=register/status` (`src/farmbench/tools/registry/manure-storage.ts:85-286`), `get_mmp_status` (`tools/registry/compliance.ts:778`), `get_waste_status` (`tools/registry/operations.ts:71`). |
| Schema | Generated fallback for `manage_manure` (see MNP-LAG-01); read-narrowed for `get_*`. |
| Availability | No `available` predicate; `manage_manure` `M/A/E`, status tools `*`. |
| Kind table | `MANURE_STORAGE_KINDS.lagoon = { label: 'Lagoon', overflowFineCents: 18_000 }` (`src/farmbench/engine/manure-storage.ts:89-93`). |
| Cost table | `MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY.lagoon = 0.8` (`:317-323`); `manureFacilityRegistrationCostCents` (`:326-339`). |
| Bounds | `MAX_MANURE_FACILITIES = 12` (`:110`), enforced at registration (`:363`) and by the invariant (`src/farmbench/engine/state/manure-invariants.ts:344`). |
| Handler | `registerManureFacility` (`:342-390`): kind/capacity/id validation, `ALREADY_CONTAINED`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`, then a balanced `storage`/`cash` posting (`:251-297`). |
| Persisted state | `ManureFacilityRecord` (`:117-123`) in `ManureStorageState` (`:173-178`). |
| Observation / alert | Status (`registry/manure-storage.ts:124-173`), observation `manureReadinessObservation` (`src/farmbench/engine/observe.ts:3227-3265`), `manureAlerts` (`manure-storage.ts:1168-1279`). |
| Ledger / NAV | Registration debits `storage`, credits `cash`; NAV `cost x condition` (`src/farmbench/engine/scoring-nav-helpers.ts:58-70`). |
| Exact symbols | `MANURE_STORAGE_KINDS`, `MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY`, `registerManureFacility`, `MAX_MANURE_FACILITIES`. |

## Trace

1. The register action validates `kind` against the three kinds and reads `capacityKg` (`manure-storage.ts:99-111`).
2. The engine re-validates, prices `capacity x 0.8`, checks cash and posts once.
3. The record appears in status/observation/alerts and in NAV through its condition.
4. The invariant caps the collection.

## What holds

- Priced, once, bounded registration.
- State-derived readouts; one per-kind fine authority.
- Specific duplicate/cap/cash refusals.

## Gaps

- Provider schema cannot express `kind`/`capacityKg` (MNP-LAG-01).
- The prompt's three-table premise is stale (MNP-LAG-05).

## Finding links

MNP-LAG-01 (High), MNP-LAG-05 (Low).
