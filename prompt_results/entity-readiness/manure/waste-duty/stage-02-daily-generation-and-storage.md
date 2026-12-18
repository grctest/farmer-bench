# Stage 2 — Daily generation and storage dynamics

**Verdict: Fully functional** (mechanically; across a tick and a year boundary by source arithmetic).

Evidence frame: seed `1`, `standard`, default opening scenario, 365-day horizon (recorded, not executed). All rows **source-verified**.

## Evidence matrix

| Gate | Requirement | Source symbol / line | Class | Result |
|---|---|---|---|---|
| Exposed | status read reports generation/fill | `tools/registry/manure-storage.ts#manage_manure action=status :210-259` (`dailyGenerationKg`, `nightFillKg`, labelled estimators) | source-verified | Pass |
| Reachable | facility registered, herd present | `registerManureFacility :343-391`; herd pool from `state.livestock[].manureKg` | source-verified | Pass |
| Executed | Night caller live | `src/farmbench/engine/finance-system.ts:186` calls `advanceManureStorageNight(next, ctx.clock, ctx.seed)` inside the Night-only composer (`finance-system.ts:140-142`) | source-verified | Pass |
| Effective | adds by animal unit, applies capacity, overflow fine | `dailyManureKg :528-536` uses `manureForDays(species, head, 1)`; `advanceManureStorageNight :568-625` fills only `capacityHeadroomKg`, clamps excess and charges `MANURE_STORAGE_KINDS[kind].overflowFineCents` once per overflow mark (`:590-617`) | source-verified | Pass |
| Effective | single generation authority | Night fill uses `manureReconciliation(state).fillKg` (`:568`), i.e. the herd-pool delta, not a second per-head estimate; `dailyManureKg` is labelled `calibrated_per_head` on the read only | source-verified | Pass |
| Durable | persists across tick and year boundary | `withStorage` writes `facilities`, `windrows`, `hauls`, `massLedger`; `manureStorageLastHerdKg` re-stamped to `herdManureKg` at `:697`; day ordinals use `yearIndex * 365 + day` (`:647-649`) | source-verified | Pass |
| Durable | mass conservation invariant | `state/manure-invariants.ts#assertManureStorageMassConservation :322-375`: `filled - applied - hauled - windrowFeed - clampLoss` equals sum of `levelKg` within 1 kg | source-verified | Pass |
| Observable | freeboard/fill alerts | `manure-storage.ts#manureAlerts :1185-1213`, using `manureStorageSafe` (`:1200`) and `daysToFull` (`:704-722`); joined into `observe-views.ts:5062` | source-verified | Pass |
| Recoverable | overflow mark clears | `advanceManureStorageNight :618-623` deletes the mark once level ≤ `capacity × (1 - MANURE_PROVISIONAL_FREEBOARD_PCT)` | source-verified | Pass |

## Complete trace

- **Public tool / schema:** `manage_manure action=status` (`field_work`, `M/A/E`, closed schema `manure-storage.ts:36-48,130-176`).
- **Registration / availability:** `manureStorageToolEntries` spread at `tools/registry.ts:166`; no `available`/`prerequisite` gate.
- **Handler → engine mutation:** status read calls `dailyManureKg` and `manureReconciliation` (`manure-storage.ts:219-222`). The actual Night mutation is `advanceManureStorageNight`: it first draws today's applied mass (`appliedTodayKg :539-556`, skipping `storageDrawn` records), then fills from `fillKg` proportional to each facility's headroom, clamps to capacity, charges an overflow fine once per `manureOverflowMarks` entry, cures windrows (`COMPOST_TURNS_REQUIRED = 3`, `COMPOST_CURE_DAYS = 60`, `COMPOST_CURE_LABOUR_HOURS` booked once), and removes clamp-loss kilograms from the herd pool (`:692`).
- **Scheduler / Night caller:** `createFinanceSystem` Night composer, `finance-system.ts:186`, after `settlementSweepsNight` and before `covenantsNight`.
- **Persisted state / invariants:** `manureStorage.facilities[].levelKg`, `massLedger`, `manureOverflowMarks`, `manureStorageLastHerdKg`; checked by `assertManureStorageMassConservation` and `assertManureStorageState` (`invariants-extra.ts:1376-1424`, imported caps at `:71-73`).
- **Observation / alert:** `manureAlerts` → `observe-views.ts#alerts` → `buildObservation` (`observe.ts:4013`); `get_mmp_status`/`get_waste_status` expose the related cadence/due dates.
- **Ledger / NAV settlement:** overflow fine and cure labour post via `pay()` to `fines`/`labor`; registered facilities are valued by `manureFacilityNavValueCents` (`scoring-nav-helpers.ts:46`) inside the `structures` bucket of both NAV bases.

## Notes

- `manureReconciliation` is a live helper, not a documented-only one: Night fill (`manure-storage.ts:568`), `daysToFull` (`:714`) and alerts (`:1215`), plus the tool status read (`manure-storage.ts:221`).
- Overflow fine amounts are per storage kind (pit 12,000c, lagoon 18,000c, stockpile 8,000c); the "500c base spill penalty" belongs to the waste system, not the facility — see F-WD-04.

## Regression scenarios

- Positive: register a pit with capacity 1,000 kg, generate herd manure over several Nights, confirm `levelKg` rises by the delta, a near-full facility raises `manure:full:*`, and an over-capacity Night posts exactly one `MANURE_OVERFLOW` fine and mark.
- Negative: a same-day application followed by the Night pass must not debit the same kilograms twice (`storageDrawn` skip at `manure-storage.ts:544-552`), and a negative herd delta must not mint storage (`fillKg = max(0, herdKg - lastHerdKg)` at `:464`).
