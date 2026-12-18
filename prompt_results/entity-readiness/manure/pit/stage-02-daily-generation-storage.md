# Stage 2 — Daily generation and storage dynamics (`pit`)

All statements **source-verified**; no runtime probe.

## Evidence matrix

| Gate | Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|---|
| Generation authority | One live authority: `manureReconciliation(state).fillKg = max(0, herdKg − lastHerdKg)`, not a second per-head estimate. `dailyManureKg` is a labelled estimator used for status/forecast only. | `manure-storage.ts#manureReconciliation` `:447-466`, `#dailyManureKg` `:528-536`, `#herdManureKg` `:393-401`. | source-verified | Pass |
| Executed / Night caller | `advanceManureStorageNight` is imported and called in the Night finance composer. | `engine/finance-system.ts:48` (import), `:186` (`next = advanceManureStorageNight(next, ctx.clock, ctx.seed)`). | source-verified | Pass |
| Effective | Each Night draws applications already applied, fills only available headroom pro rata, clamps at capacity, and charges the kind's overflow fine once per overflow episode. | `manure-storage.ts#advanceManureStorageNight` `:559-701` (fill `:573-590`, fine `:590-617`, marks `:618-623`, cure `:626-677`). | source-verified | Pass |
| Persisted across tick / year | `levelKg`, `manureOverflowMarks` and `manureStorageLastHerdKg` are written into extended state; mass ledger accumulates filled and clamp loss; day/year ordinals use `yearIndex*365+day`. | `manure-storage.ts:678-700`; `state/invariants-extra.ts#assertManureStorageState` `:1406-1426`. | source-verified | Pass |
| Guard caller (scope guardrail) | `manureStorageSafe` is called by `manure-storage.ts` (`manureAlerts` freeboard check), not by the Night fill itself; the Night uses physical headroom + clamp + fine. `manureReconciliation` supplies generation and pooled draw. | `manure-storage.ts#manureAlerts` `:1197-1213`; `#advanceManureStorageNight` `:568-570`; `waste-system.ts#manureStorageSafe` `:450-466`. | source-verified | Pass (honest identification) |
| Capacity / NAV | Condition decays monthly; NAV uses condition-derated registration cost. | `finance/structure-wear-night.ts:33-46`; `scoring-nav-helpers.ts#manureFacilityNavValueCents` `:46-58`. | source-verified | Pass |

## Complete trace

- **Public tool / schema.** No dedicated "night" tool; state entry is synchronous `manage_manure action=register` (schema in stage 1) and the read is `manage_manure action=status`. The Night path has no agent-callable tool, by design (non-interactive). **source-verified.**
- **Registration / availability predicate.** Night passes are no-ops unless the `manureStorage` seam with ≥1 facility exists (`manure-storage.ts:564-565`). **source-verified.**
- **Handler / engine mutation.** `advanceManureStorageNight`:
  1. `generation = manureReconciliation(state).fillKg` (herd-pool delta, clamped ≥0).
  2. `drawdown = appliedTodayKg(state,clock)` skips records stamped `storageDrawn:true`; `next = drawManureFromStorage(state, drawdown, 'applied')`.
  3. `acceptedKg = min(generation, capacityHeadroomKg)`; `clampLossKg = generation − acceptedKg`.
  4. Each facility gets `fillKg = acceptedKg × (headroom/totalHeadroom)`, `levelKg = min(capacity, level+fill)`.
  5. On `clampLossKg>0` and a facility at capacity, pay `MANURE_STORAGE_KINDS[kind].overflowFineCents` (pit = 12,000c) once, emit `MANURE_OVERFLOW` notice with `enablingTool` mapped to `manage_manure`; clear the mark below 90% fill (`MANURE_PROVISIONAL_FREEBOARD_PCT = 0.1`, `:1161`).
  6. Windrows cure when `turnCount >= COMPOST_TURNS_REQUIRED(3)` and `age >= COMPOST_CURE_DAYS(60)`, charging `COMPOST_CURE_LABOUR_HOURS`.
  7. `removeManureFromPool(stored, clampLossKg)`, then stamp `manureStorageLastHerdKg = herdManureKg(...)` and overflow marks.
  **source-verified.**
- **Scheduler / Night caller.** `createFinanceSystem` composer (`finance-system.ts`): `structuresWearNight` at `:161`, `advanceManureStorageNight` at `:186`; waste/MMP sweeps run in `finance/lending-night.ts:126,168`. **source-verified.**
- **Persisted state / invariants.** `withStorage`/`withMassDelta` (`:217-249`); mass invariant `expected = filled − applied − hauled − windrowFeed − clampLoss` vs sum `levelKg` within 1 kg (`manure-invariants.ts:340-356`); caps via imported constants (`:357-364`). **source-verified.**
- **Observation / alert.** `manage_manure status` publishes both `dailyGenerationKg` (`generationEstimator:'calibrated_per_head'`) and `nightFillKg` (`nightFillEstimator:'herd_pool_delta'`) so the two numbers cannot be mistaken (`manure-storage.ts` tool `:219-222`); `manureAlerts` surfaces fill, freeboard and reconciliation (`manure-storage.ts:1185-1224`); `manureOverflowMarks` validated at `invariants-extra.ts:1419-1426`. **source-verified.**
- **Ledger / NAV settlement.** Overflow fine posts a balanced `fines`/`cash` entry inside `pay`; cure labour posts to `labor`/`cash`; NAV derates facility capital by condition. **source-verified.**

## Verdict

**Pass.** Single generation authority, live Night caller, kind-specific once-per-episode overflow fine, persisted fill and mass balance. The Night fills to capacity (freeboard is an alert/efficacy condition, not a hard fill stop) — consistent with the documented "free will with fines" posture, not a hidden blocker. **source-verified.**

## Resolved since prior audit

No prior finding mapped to generation/storage; the prior "Night caller live" statement matches current source. **historical** lead only.
