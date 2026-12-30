# Stage 10 — Byproducts and manure

## Scope

Each broiler yields about 0.03 kg of manure per day. Verify manure accumulates into inventory or a manure store via `advanceHerdForTick`, that it can be land-applied or sold with correct nutrient content, that spreading respects setback and capacity rules in `nutrient-herd-detail`, and that bedding and manure stay distinct flows and persist across the phase boundary.

**Stage verdict: functional for the broiler-side accrual and store flows (source-verified).** Spread setbacks/capacity are shared manure-management rules and were not re-audited beyond the broiler outlet; the manure accrual, storage reconciliation and clearing are live.

## Evidence matrix

| Check | Public tool/action — schema | Handler | Engine mutation / state | Observation / alert | Ledger / NAV | Exact source symbol | Evidence |
|---|---|---|---|---|---|---|---|
| Broiler manure rate 0.03 kg/head/day | tick | `updateLivestock` (`manureKgPerHead: daily_manure_kg_per_head / 4`) | `herd.manureKg += head * 0.03/4` each tick | `get_herd_status` (`manureKg`) | n/a | `src/farmbench/engine/livestock-tick.ts` L1665, `src/farmbench/engine/livestock.ts#updateLivestock` | source-verified |
| Manure handling cost | tick (Night) | `advanceHerdForTick` once-keyed `MANURE-HANDLING:${herd.id}:${year}-${day}` | `MANURE_HANDLING_CENTS_PER_HEAD_DAY = 1` per head | none | `labor` debit, `cash` credit | `src/farmbench/engine/livestock-constants.ts#MANURE_HANDLING_CENTS_PER_HEAD_DAY`, `livestock-tick.ts` L1704–1732 | source-verified |
| Pool is the single authority | `get_herd_status`, `get_manure_storage` | `herdManureKg`, `manureReconciliation` | sums `herd.manureKg`; `fillKg = max(0, herdKg - lastHerdKg)` | `manureReconciliation` | n/a | `src/farmbench/engine/manure-storage.ts#herdManureKg`, `#manureReconciliation` | source-verified |
| Store registration, haul/sell/pile | `manage_manure_storage {action: register / status / haul / sell / pile / turn / apply / dispose, facilityId, kind, capacityKg, kg, distanceKm}` | `manureStorageToolEntries` | `extendedSystems.manureStorage.facilities` (levelKg, capacityKg); `hauls`; `windrows` | `MANURE_OVERFLOW` notice; `daysToFull` | registration cost; haul/sell cash | `src/farmbench/tools/registry/manure-storage.ts`, `src/farmbench/engine/manure-storage.ts` | source-verified |
| Night reconciliation fills storage from the pool | Night pass | `advanceManureStorageNight` (via `finance-system.ts`) | adds `generation` to facilities up to headroom; overflow penalty+notice; withdraws `appliedTodayKg` | `MANURE_OVERFLOW` | overflow fine | `src/farmbench/engine/manure-storage.ts#advanceManureStorageNight` | source-verified |
| Land application | `apply_manure {fieldId, manureKg, method, ...}` | `manureToolEntries` (`apply_manure`) | `removeManureFromPool` (herd pool) -> soil N/P/K | `get_manure_applications` | spread cost | `src/farmbench/tools/registry/manure.ts`, `engine/manure-application.ts` | source-verified |
| Sell bulk lot | `sell_bulk_lot {lotId, quantity}` | `manureToolEntries` | `removeManureFromPool` | result | cash at catalog price (caller price ignored) | `src/farmbench/tools/registry/manure.ts` | source-verified |
| Bedding and manure stay distinct | `perform_species_chore {manage_litter}` vs tick | `speciesDetail.litterConditionPct` vs `herd.manureKg` | separate persisted fields, separate writers | `litter` and `manureKg` both in status | n/a | `src/farmbench/engine/species-husbandry.ts`, `livestock.ts` | source-verified |
| Persists across phase/year | tick | `herd.manureKg` unchanged until drawn; `advanceManureStorageNight` tracks `manureStorageLastHerdKg` | persists on the herd/extendedSystems | `get_herd_status` | n/a | `livestock-tick.ts`, `manure-storage.ts` | source-verified |

## Trace

- **Exposed:** `manage_manure_storage` (all actions) and `apply_manure` / `activate_pollution_rider` at order 19; `get_herd_status` publishes `manureKg`.
- **Reachable:** the herd pool accrues from day one with no opt-in; a storage facility is optional (`manage_manure_storage action=register`), and `apply_manure` has its own field/soil prerequisites. The storage capacity check uses the shared `advanceManureStorageNight` fill; an unregistered facility means the pool stays on the herd until applied/sold.
- **Executed:** `updateLivestock` adds `head * 0.03/4` per tick (four ticks → 0.03 kg/head/day); the Night pass pays the once-keyed handling wage (0.01 dollar/head), fills storage from the pool delta, and applies overflow fines once per facility-day.
- **Effective:** manure quantity is real and increases linearly with head; application changes field soil N/P/K (`engine/manure-application.ts` nutrient math) and storage/fines settle cash. The pool is derived from the same persisted `herd.manureKg` as the field path, so it cannot be double-counted.
- **Observable and recoverable:** `get_herd_status` shows `manureKg`; `MANURE_OVERFLOW` names the facility; `manage_manure_storage action=status` reports fill/headroom; `removeManureFromPool` returns `{state, removedKg}` so a request above the pool draws only what exists.
- **Settled and durable:** the handling wage is posted once per herd-night with a ledger once-key (a Night re-run cannot double-charge); storage levels and the `manureStorageLastHerdKg` mark persist; a year boundary retains the pool and facilities.
- **Repeatable:** each new batch accrues the same rate; storage registration is bounded (`MAX_MANURE_FACILITIES`).

## Findings

None for the broiler side. Note that the storage overflow fine and the setback/winter bans are shared manure-management rules; this audit did not re-derive them beyond the broiler-dependent call path. The dual `manureKg`/`litterConditionPct` flows are correctly distinct.

## Regression scenarios

- **Positive:** buy 1,000 broilers, tick 1 full day -> `herd.manureKg ≈ 30`; `apply_manure` on a field draws the requested kg from the pool and adds N/P/K; a registered storage facility accepts the pool delta at Night.
- **Negative:** `apply_manure` for more than `herdManureKg` draws only the available amount (no negative pool); a second Night run on the same day does not book a second handling wage (once-key); `manage_litter` does not change `herd.manureKg` and manure accrual does not change `litterConditionPct`.
