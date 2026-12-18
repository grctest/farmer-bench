# Stage 1 - Daily mass accrual and overflow charge

Test question: do `dailyManureKg` and `advanceManureStorageNight` fill the store from real herd state, and does crossing capacity post an overflow charge exactly once per trigger instead of indefinitely?

Verdict: **PASS** (with F-25-01, F-25-02).

## Evidence matrix

| Claim | Source | Evidence class |
| --- | --- | --- |
| Night pass runs on the Night tick | `src/farmbench/engine/finance-system.ts#createFinanceSystem` line 186 (`next = advanceManureStorageNight(next, ctx.clock, ctx.seed)`) | source-verified |
| Per-head daily estimate reads calibrated herd baselines | `src/farmbench/engine/manure-storage.ts#dailyManureKg` (lines 528-536) via `calibratedSpecies` and `calibrated-livestock.ts#manureForDays` | source-verified |
| Night fill uses the single herd-pool delta, not the per-head estimate | `manure-storage.ts#manureReconciliation` (447-466), consumed at `#advanceManureStorageNight` line 568 (`fillKg`) | source-verified |
| Facility registration is priced and capped | `manure-storage.ts#registerManureFacility` (343-391), `#MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY` (318-324), `#MAX_MANURE_FACILITIES` = 12 (111) | source-verified |
| Fill is capped by headroom; excess leaves the herd pool | `advanceManureStorageNight` lines 573-589 (acceptedKg = min(generation, headroom)), line 692 (`removeManureFromPool(stored, clampLossKg)`) | source-verified |
| Overflow fine posts once per episode | `advanceManureStorageNight` lines 590-617 guarded by `marks` from `extendedSystems.manureOverflowMarks`; mark cleared at 618-623 only when `levelKg <= capacityKg * (1 - MANURE_PROVISIONAL_FREEBOARD_PCT)` | source-verified |
| Overflow fine is kind-priced | `MANURE_STORAGE_KINDS` (89-93): pit 12,000c, lagoon 18,000c, stockpile 8,000c | source-verified |
| Overflow marks are validated | `src/farmbench/engine/state/invariants-extra.ts#assertManureStorageState` lines 1419-1426 (unique, must name live facilities) | source-verified |
| Hauls are capped per crop year and mint an already-settled lot | `manure-storage.ts#haulManure` (747-859), `#haulsForYear` (733-740), `#MAX_MANURE_HAULS` = 24 (113), lot with `saleSettled: true` (837-848) | source-verified |

## Trace

Setup (persona): one beef herd of ~40 head, register a minimal pit `register(facilityId: 'PIT-1', kind: 'pit', capacityKg: 1000)`.

1. Herd manure accrues into `HerdState.manureKg` during the livestock tick. At Night, `manureReconciliation` returns `fillKg = max(0, herdKg - manureStorageLastHerdKg)`.
2. First Night with `generation > headroom`: `acceptedKg = headroom`, pit reaches capacity, `clampLossKg > 0`. For the pit, `pay(...)` posts a 12,000c fine to the `fines` account and a `MANURE_OVERFLOW` notice `NOTICE-MANURE-OVERFLOW-<year>-<day>-PIT-1` is appended; `PIT-1` enters `manureOverflowMarks`.
3. `removeManureFromPool(stored, clampLossKg)` discards the excess from the herd pool and the mass ledger records `filledKg += generation`, `clampLossKg += clampLoss`. The pit level stays at `capacityKg`; nothing accumulates beyond design capacity.
4. Every later Night while the level stays at capacity: the mark is present, so no second fine; the excess is still discarded each night.
5. Haul down to <= 90% capacity (or apply manure): next Night the mark is deleted (lines 618-623). A later overflow is a new episode and charges again.
6. Hauling is bounded to 24 records per crop year and produces a zero-book-value lot whose sale cannot pay twice (`saleSettled`).

## Observed codes and score effects

- `RECORD_CAP_EXCEEDED` (13th facility, 25th haul of a year), `ALREADY_CONTAINED` (duplicate facility id), `INSUFFICIENT_FUNDS` (registration/freight), `INSUFFICIENT_INVENTORY` (haul more kilograms than the facility holds).
- Cash effect: registration cost `capacityKg x 1.2c` for a pit, fine 12,000c per overflow episode, haul freight from `elevator.ts#freightCostCents`, optional manure revenue at the catalog/provisional price.
- NAV: facility value is priced in the structures bucket through `scoring-nav-helpers.ts#manureFacilityNavValueCents`; the overflow fine is an expense that reduces cash/equity once.

## Why this is a pass

The tactic cannot accumulate mass for free: the store is mass-capped, the excess is destroyed from the pool, and the overflow event is priced and noticed. The fine is bounded to one per episode by persisted marks, and the mark set is invariant-validated, so a caller cannot pre-clear it. The two Low findings refine the pricing edges rather than defeating the gate.
