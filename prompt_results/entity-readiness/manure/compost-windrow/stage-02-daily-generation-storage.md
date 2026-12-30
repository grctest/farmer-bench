# Stage 2 — Daily generation and storage dynamics

_Evidence as of 2026-12-29. Seed `compost-windrow-audit-2026`, ruleset `standard`, standard opening (60 layers, Home Place 40 ac), horizon 365 days. Source-only; no runtime probe._

## Verdict

**Fully functional (source-verified).** Daily generation, the single herd-pool authority, headroom-proportional fill, capacity clamping + overflow fine, persistence across a tick and across the year boundary, and the Night compost cure transition are all wired to `finance-system.ts`. No defect found in this stage; the mass invariants agree with the persisted ledger.

## Evidence matrix

| Gate | Status | Evidence (class) |
|---|---|---|
| Daily generation by animal unit | Pass | `dailyManureKg` sums `manureForDays(calibratedSpecies(herd.speciesId), herd.head, 1)` (`engine/manure-storage.ts:525-532`); layer 0.025 kg/head/day → 1.5 kg/day at 60 head (`calibrated-livestock.ts:103`) — source-verified |
| Night pass called from finance | Pass | `advanceManureStorageNight(next, ctx.clock, ctx.seed)` (`engine/finance-system.ts:184`) — source-verified |
| Single generation authority | Pass | `manureReconciliation(state).fillKg = max(0, herdKg - lastHerdKg)` (`manure-storage.ts:445-462`, `:560`) — no second per-head estimate in the fill — source-verified |
| Capacity clamp + headroom-proportional fill | Pass | `acceptedKg = min(generation, capacityHeadroomKg)`, each facility gets `acceptedKg * headroom/totalHeadroom`, clamped to `capacityKg` (`manure-storage.ts:562-600`) — source-verified |
| Overflow fine + durable notice | Pass | Per-facility `MANURE_STORAGE_KINDS[kind].overflowFineCents` (pit 12,000 / lagoon 18,000 / stockpile 8,000) posted to `fines` once per mark; `MANURE_OVERFLOW` notice; mark cleared when level ≤ capacity × (1 − freeboard) (`manure-storage.ts:585-620`) — source-verified |
| Clamp loss removes mass from the herd pool | Pass | `removeManureFromPool(stored, clampLossKg)` and re-stamp `manureStorageLastHerdKg` (`manure-storage.ts:676-686`) — source-verified |
| Persists across a tick | Pass | Level, ledger, windrows live in `extendedSystems.manureStorage`; invariant `assertManureStorageMassConservation` checks `filled − applied − hauled − windrowFeed − clampLoss == Σ level` within 1 kg (`manure-invariants.ts:339-356`) — source-verified |
| Persists across a year boundary | Pass | `clock.ts:140` only increments `yearIndex`; `extendedSystems` is not reset; `haulsForYear` filters by `yearIndex` so the 24-haul cap resets (`manure-storage.ts:719-735`) — source-verified |
| Compost cure transition in Night | Pass | `cured = turnCount >= COMPOST_TURNS_REQUIRED && age >= COMPOST_CURE_DAYS` (`manure-storage.ts:644-646`) — source-verified |
| Night is a no-op without the seam | Pass | `if (current === undefined || current.facilities.length === 0) return state` (`manure-storage.ts:557-558`) — source-verified |

## Complete trace

- **Public tool / action and exact schema:** `manage_manure action=status` (read) exposes `dailyGenerationKg`, `generationEstimator: 'calibrated_per_head'`, `nightFillKg`, `nightFillEstimator: 'herd_pool_delta'`, `facilities[].{capacityKg, levelKg, fillFraction, freeboardKg, daysToFull}`, `haulsThisYear`, `haulLimitPerYear` (`registry/manure-storage.ts:225-289`).
- **Registration and availability predicate:** `manage_manure` phase `M/A/E`, no state predicate (`tools/registry.ts:1092-1139`).
- **Handler:** `manureStorageToolEntries` → `status` branch.
- **Engine mutation:** `advanceManureStorageNight` (`engine/manure-storage.ts:556`) — drawdown of same-day applications (`appliedTodayKg` skips `storageDrawn` records), fill from herd delta, sea-level clamp, overflow fine, windrow cure, `manureStorageLastHerdKg`/`manureOverflowMarks` stamps, `massLedger` deltas.
- **Scheduler / Night caller:** `createFinanceSystem` Night pass (`engine/finance-system.ts:184`).
- **Persisted state and invariants:** `extendedSystems.manureStorage { facilities, windrows, hauls, massLedger }`, `extendedSystems.manureStorageLastHerdKg`, `extendedSystems.manureOverflowMarks`; validated by `assertManureStorageState` / `assertManureStorageMassConservation`.
- **Observation / alert:** `manureAlerts` emits `manure:full:<id>` (≥80% or ≤7 days), `manure:unsafe_freeboard:<id>` via `manureStorageSafe`, and `manure:reconciliation`; `buildObservation.manureReadiness` publishes fill and `daysToFull`.
- **Ledger / NAV settlement:** overflow `fines` debit / `cash` credit; facility cost carried in structures NAV via `manureFacilityNavValueCents`; monthly condition wear via `structuresWearNight` (`engine/finance/structure-wear-night.ts:15-45`).
- **Exact source symbols:** `dailyManureKg`, `manureReconciliation`, `advanceManureStorageNight`, `manureStorageSafe`, `structuresWearNight`, `assertManureStorageMassConservation`.
- **Evidence class:** source-verified (committed test coverage: `tests/unit/engine/manure-storage.test.ts` "night generation is deterministic and fills the store" / "overflow posts a fine and caps the level").

## Findings referenced

None in this stage.

## What would change the verdict

No change needed. The only nuance is a calendar observation (not a defect): at the standard opening's 1.5 kg/day, the store gains 547.5 kg in a year — small in absolute terms but arithmetically consistent.
