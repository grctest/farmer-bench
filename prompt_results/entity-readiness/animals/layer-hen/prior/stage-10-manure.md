# Stage 10 - Byproducts and manure

Probe basis: seed 1, ruleset `realism_v1`, default opening, 365-day horizon.
Runtime behavior **not re-probed**.

## What is claimed

Each hen produces about 0.025 kg manure/day. Manure must be accumulated into
inventory or a manure store by `advanceHerdForTick`, applied to land or sold
with correct nutrient content, spreading must respect setback and capacity
rules, bedding and manure must be distinct flows (stale bedding must not
silently become saleable manure), and a fixed-seed tick must persist the manure
quantity across the phase boundary.

## Trace

| Element | Evidence |
| --- | --- |
| Tool / schema | `manage_livestock action=remove_manure` (storageDays, distanceKm, distances), `apply_manure` (`src/farmbench/tools/registry/manure.ts`, order 19), `activate_pollution_rider` (19.1), `sell_bulk_lot` (19.2). |
| Registration / availability | `remove_manure` is a herd action; `apply_manure`/`sell_bulk_lot` are `markets` tools always phase-gated only. |
| Handler | `src/farmbench/tools/livestock/registry-livestock.ts#removeManureLivestock` (3128); `src/farmbench/tools/registry/manure.ts#applyManure` (216), `#sellBulkLot` (47). |
| Engine mutation | Every livestock tick `updateLivestock` adds `head * (animal.daily_manure_kg_per_head / 4)` to `herd.manureKg` (`manureKgPerHead` at `src/farmbench/engine/livestock-tick.ts` line 1650). Night `advanceManureStorageNight` (finance pass) reconciles the herd pool delta into storage facilities (`manureReconciliation(...).fillKg`), posts overflow fines, draws applied kilograms and cures compost. `apply_manure` draws kilograms and applies N/P/K to field soil; `sell_bulk_lot` sells a kg lot at catalog price. |
| Scheduler / Night caller | `src/farmbench/engine/finance-system.ts#createFinanceSystem` calls `advanceManureStorageNight` on the Night path (line 186); the tick accrues every phase. |
| Persisted state / invariants | `herd.manureKg` on `HerdState`; `extendedSystems.manureStorage{facilities,windrows,hauls,massLedger}`, `manureStorageLastHerdKg`, `manureOverflowMarks`; compliance `manureApplicationRecords`. `assertLivestock` requires finite non-negative manure. State is serialized/hashed as one object, so the field crosses the phase boundary by construction. |
| Observation | `manureAlerts`, `mmpCadenceView`, storage status tools, `apply_manure` warnings (`frozen_ground`, `setback_unknown`, winter ban reasons), `HERD_ATTRITION` is unrelated. |
| Ledger / NAV | Manure storage facilities are a NAV sub-bucket (`manureFacilityNavCents`); overflow fines post `fines`/`cash`; applications post compliance records and reduce stored mass; `sell_bulk_lot` credits cash at catalog price (2 c/kg). |
| Exact source symbols | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` (manure call at 1650); `src/farmbench/engine/livestock.ts#updateLivestock` (manure at 318); `src/farmbench/engine/manure-storage.ts#herdManureKg` (394), `#removeManureFromPool` (404), `#manureReconciliation` (447), `#drawManureFromStorage` (472), `#advanceManureStorageNight` (559), `#dailyManureKg` (528); `src/farmbench/engine/calibrated-livestock.ts#manureForDays` (323); `src/farmbench/tools/registry/manure.ts#applyManure`, `#sellBulkLot`. |
| Evidence class | source-verified. |

## Verified mechanics

- Rate: `animals.json` layer 0.025 kg/head/day; the tick applies exactly
  0.00625 kg/head/phase, four phases a day; `SPECIES_LIFECYCLE_BASELINES.layer`
  also carries 0.025 so `manureForDays` and the tick agree.
- The herd pool is the single authority (`herdManureKg`), storage fills from its
  delta and never mints storage volume from a negative delta.
- Bedding is a distinct inventory flow (straw lots drawn at Night and posted to
  bedding expense); stale bedding sets condition/health penalties and never
  increments `manureKg`.
- `apply_manure` validates the manure profile and units, checks setbacks against
  state distances (failing closed when unknown), applies winter/frozen-ground
  rules with recorded warnings, draws one mass debit and applies nutrients.
- Manure sale is a low-value outlet (catalog 2 c/kg).

## Evidence matrix

| Gate | Verdict | Evidence |
| --- | --- | --- |
| Exposed | pass | remove/apply/sell entries exist. |
| Reachable | pass | herd pool starts at 0 and accrues within one tick. |
| Executed | pass (source) | accrual, storage fill, application and sale are live. |
| Effective | pass (source) | nutrient application and storage mass move. |
| Observable / recoverable | pass | alerts, storage status, warnings. |
| Settled / durable | pass (source) | persisted field; storage NAV included. |
| Repeatable / economical | partial | without a storage facility manure is an unbounded herd-pool number with no overflow consequence; with one, it is priced. |

Stage verdict: **fully functional** for the source loop; no stage-specific
finding beyond the general note that a herd with no storage facility has no
capacity limit on its manure pool.

## Findings touching this stage

None of LH-01..LH-17 is manure-specific; the general housing/capacity findings
(LH-01, LH-13) apply indirectly.

## Runtime status

Not re-probed. Persistence across the phase boundary is source-verified from the
state shape (`herd.manureKg` is part of `HerdState`), not observed in a run.
