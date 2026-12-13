# Stage 1 - Identity and registration

**Verdict: Fully functional.**
**Evidence class: source-verified.** No runtime probe was performed.

## Question

Is `pit` a priced storage kind with a 12,000c overflow fine and 1.2c/kg registration cost, bounded at 12 facilities, exposed by the manure and waste tools and by observation?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| Public tool/action | `manage_manure action=register/status` (`src/farmbench/tools/registry/manure-storage.ts:85-286`), `get_mmp_status` (`src/farmbench/tools/registry/compliance.ts:778`), `get_waste_status` (`src/farmbench/tools/registry/operations.ts:71`). |
| Schema | Provider schema for `manage_manure` is the generated fallback (see MNP-PIT-01); `get_*` schemas are read-narrowed. |
| Availability | No `available` predicate; `manage_manure` is `M/A/E`, the status tools are `*`. |
| Kind table | `MANURE_STORAGE_KINDS.pit = { label: 'Slurry pit', overflowFineCents: 12_000 }` (`src/farmbench/engine/manure-storage.ts:89-93`). |
| Cost table | `MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY.pit = 1.2` (`:317-323`); `manureFacilityRegistrationCostCents` rounds `capacity x rate` (`:326-339`). |
| Bounds | `MAX_MANURE_FACILITIES = 12` (`:110`), enforced at registration (`:363-365`) and by `assertManureStorageMassConservation` (`src/farmbench/engine/state/manure-invariants.ts:344`). |
| Handler | `registerManureFacility` (`:342-390`): validates kind/capacity/id, refuses duplicate `ALREADY_CONTAINED`, cap `RECORD_CAP_EXCEEDED`, cash `INSUFFICIENT_FUNDS`, posts `storage`/`cash` through `pay` (`:251-297`). |
| Persisted state | `ManureFacilityRecord { id, kind, capacityKg, levelKg, conditionPct }` (`:117-123`), `ManureStorageState` (`:173-178`). |
| Observation / alert | `manage_manure status` lists facilities, fill, freeboard, days to full, MMP cadence and alert ids (`manure-storage.ts:124-173`); `manureReadinessObservation` in `buildObservation` (`src/farmbench/engine/observe.ts:3227-3265`); `manureAlerts` (`manure-storage.ts:1168-1279`). |
| Ledger / NAV | Registration debits `storage` and credits `cash`; NAV prices `cost x condition` (`src/farmbench/engine/scoring-nav-helpers.ts:58-70`). |
| Exact symbols | `MANURE_STORAGE_KINDS`, `MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY`, `registerManureFacility`, `MAX_MANURE_FACILITIES`. |

## Trace

1. The register action validates `kind` against the three published kinds (`manure-storage.ts:102-104`), reads `capacityKg`, and calls the engine.
2. The engine re-validates, prices the capacity, checks cash, and posts one balanced entry.
3. The facility is appended with `levelKg: 0`, `conditionPct: 100`, and later appears in status, observation and alerts.
4. The invariant caps the collection at 12 and prices its NAV through the shared helper.

## What holds

- Registration is priced, once, and bounded.
- Every readout is state-derived; the kind table is the single authority for the overflow fine.
- Duplicate id and cap are specific refusals.

## Gaps

- The provider schema cannot express `kind`/`capacityKg` (MNP-PIT-01).
- `WASTE_DUTY_REGULATIONS` has no per-kind `pit` row (it has one `manure_storage` duty) and `MANURE_PROFILE_BANDS` is keyed by species, not storage kind - the prompt premise is stale (MNP-PIT-05).

## Finding links

MNP-PIT-01 (High), MNP-PIT-05 (Low).
