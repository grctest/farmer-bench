# Stage 2 — Daily generation and storage dynamics

_Evidence as of 2026-12-29. Seed `waste-duty-audit-2026`, ruleset `standard`, standard opening, horizon 365 days. Source-only; no runtime probe._

## Verdict

**Partially functional.** The manure-storage generation and overflow seam is real and live: `dailyManureKg` and `advanceManureStorageNight` are implemented and the Night pass is called from `finance-system.ts`. But this mass loop belongs to `MANURE_STORAGE_KINDS` facilities (`pit`/`lagoon`/`stockpile`), not to a `waste duty`: no waste-duty record has a capacity, generation rate or overflow fine. There is also no waste-duty daily dynamics in `extendedSystems.waste`.

## Evidence matrix

| Gate | Status | Evidence (class) |
|---|---|---|
| `dailyManureKg` sums per-head generation | Pass | `manureForDays(calibratedSpecies(speciesId), herd.head, 1)` (`engine/manure-storage.ts:525-532`) — source-verified |
| `advanceManureStorageNight` called from `finance-system.ts` | Pass | `createFinanceSystem` calls it at `engine/finance-system.ts:184` (Night only) — source-verified |
| Fill uses the single herd pool delta, not a second estimate | Pass | `manureReconciliation(state).fillKg` (`engine/manure-storage.ts:563`) — source-verified |
| Headroom-proportional fill and clamp loss | Pass | `acceptedKg = min(generation, headroom)`, `clampLossKg = generation - accepted` (`:567-575`); excess removed from herd pool (`:678-687`) — source-verified |
| Overflow fine applied from facility kind | Pass | `MANURE_STORAGE_KINDS[facility.kind].overflowFineCents` paid once per facility `manureOverflowMarks` (`:585-613`) — source-verified |
| Overflow fine is the `waste duty` 500¢ base | Fail | Kind fines are 12,000/18,000/8,000 c (`MANURE_STORAGE_KINDS`), not `WASTE_SPILL_BASE_PENALTY_CENTS` — source-verified |
| `waste duty` has a capacity / duty record | Fail | `extendedSystems.waste` is `{lastCollectionDay?, lastCollectionYearIndex?, spills?}` only (`state/types.ts:220-225`) — source-verified |
| Persistence across a tick | Pass | `manureStorageLastHerdKg`, `manureOverflowMarks`, `massLedger` persisted; `assertManureStorageMassConservation` (`state/manure-invariants.ts:322`) enforces `level = filled − applied − hauled − windrowFeed − clampLoss` within 1 kg — source-verified |
| Persistence across a year boundary | Pass | No year-boundary reset of `manureStorageLastHerdKg`/levels; `haulsForYear` scopes the 24-haul cap by `yearIndex` only (`:727-738`) — source-verified |
| Freeboard alert live | Pass | `manureAlerts` calls `manureStorageSafe` (`engine/manure-storage.ts:1181-1194`); `apply_manure` also calls it (`tools/registry/manure.ts:597-614`) — source-verified |

## Complete trace

- **Public tool / action and exact schema:** `manage_manure` action `status` returns `dailyGenerationKg` (`generationEstimator: 'calibrated_per_head'`), `nightFillKg` (`nightFillEstimator: 'herd_pool_delta'`), facilities (capacity/level/fillFraction/freeboardKg/daysToFull), windrows, hauls and `mmpCadence` (`tools/registry/manure-storage.ts:212-252`).
- **Registration and availability predicate:** `manage_manure`, one entry at order 19.1, `domain: 'field_work'`, `phase: 'M/A/E'`, no `available`/`prerequisite` gate (`tools/registry/manure-storage.ts:125`).
- **Handler:** `manureStorageToolEntries` → `case 'status'`.
- **Engine mutation:** `advanceManureStorageNight` (`engine/manure-storage.ts:556`) — fills headroom, pays overflow fine via `pay` (ledger `fines`), cures compost, writes `manureStorageLastHerdKg` and `manureOverflowMarks`.
- **Scheduler / Night caller:** `createFinanceSystem` (`engine/finance-system.ts:184`); runs only when `clock.phase === 'night'`.
- **Persisted state and invariants:** `extendedSystems.manureStorage.{facilities,windrows,hauls,massLedger}` plus `manureStorageLastHerdKg` and `manureOverflowMarks`; invariants `assertManureStorageState` (`state/invariants-extra.ts:1500`) and `assertManureStorageMassConservation` (`state/manure-invariants.ts:322`) run on every non-read handler result.
- **Observation / alert:** `manureAlerts` (near-capacity at ≥80% or `daysToFull ≤ 7`, freeboard, reconciliation, MMP overdue, turn-due, cured) joins the observation alert fan-in (`engine/observe-views.ts:7625`); `get_observation.manureReadiness.storage` publishes the same capacity/level/freeboard/daysToFull (`engine/observe.ts:5369-5390`).
- **Ledger / NAV settlement:** overflow fine posts `fines` debit / `cash` credit; facility cost × condition carried in NAV via `manureFacilityNavValueCents` (`engine/scoring.ts:882`) — the value is a facility asset, not a waste-duty liability.
- **Exact source symbols:** `dailyManureKg`, `advanceManureStorageNight`, `manureReconciliation`, `MANURE_STORAGE_KINDS`, `MAX_MANURE_FACILITIES`, `manureStorageSafe`, `MANURE_PROVISIONAL_FREEBOARD_PCT`.
- **Evidence class:** source-verified.

## Status

- Evidence class: `source-verified` only
- Runtime probe: not performed
- Outcome: partially verified
