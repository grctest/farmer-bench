# Stage 2 — Daily generation and storage dynamics

**Verdict: Source-functional (runtime not re-probed).** `dailyManureKg` and `advanceManureStorageNight` are live on the Night path from `finance-system.ts`, fill facilities from the single herd-pool delta, apply capacity-proportional clamping and a once-per-event overflow fine, and persist the balance across a tick. All evidence `source-verified`.

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Per-head daily generation estimator | `manure-storage.ts#dailyManureKg` `:528-536`, `#calibratedSpecies` `:307-315` | source-verified |
| Night fill uses herd-pool delta, not a second estimator | `manure-storage.ts#manureReconciliation` `:447-466`, `#advanceManureStorageNight` `:568-578` | source-verified |
| Capacity headroom proportional fill, overflow fine + notice, freeboard recovery | `manure-storage.ts#advanceManureStorageNight` `:573-625`; `MANURE_STORAGE_KINDS` overflow fines `:89-93` | source-verified |
| Night caller is live | `finance-system.ts:48,186` | source-verified |
| Cure transition on `manure.compost` stream | `manure-storage.ts#advanceManureStorageNight` `:626-677` | source-verified |
| Balance survives tick via per-tick invariant | `state/manure-invariants.ts#assertManureStorageMassConservation` `:322-375`; `tick.ts:109-118` | source-verified |
| Facility condition decays on the Night path | `finance/structure-wear-night.ts#structuresWearNight` `:12,33-52`; `finance-system.ts:161` | source-verified |

## Complete trace

- **Public tool/action + exact schema:** there is no per-day "fill" action. `manage_manure action:status` (`tools/registry/manure-storage.ts:210-259`) exposes both estimators with labels (`dailyGenerationKg`/`generationEstimator: 'calibrated_per_head'`; `nightFillKg`/`nightFillEstimator: 'herd_pool_delta'`) and facility fill fraction/daysToFull. The `manage_manure` schema (stage 1) admits `status` with no required args.
- **Registration and availability predicate:** see stage 1 — `manage_manure` is phase M/A/E, no extra state predicate. Fill/cure run only at Night regardless of tool availability.
- **Handler:** none for accrual; Night systems drive it.
- **Engine mutation:** `advanceManureStorageNight`: if no storage seam or no facilities, no-op (`:564-565`). `generation = manureReconciliation(state).fillKg = max(0, herdKg − lastHerdKg)` (`:568`, `:447-466`); `drawdown = appliedTodayKg(state, clock)` excludes records already stamped `storageDrawn` (`:539-556`, `:569-570`). Facilities are filled from `acceptedKg = min(generation, capacityHeadroom)` proportionally to each facility's headroom (`:578-589`). If generation exceeds headroom, `clampLossKg` is removed from the herd pool once and, for each facility that tops over, a `MANURE_STORAGE_KINDS[kind].overflowFineCents` charge plus a dated `MANURE_OVERFLOW` notice is posted once (tracked in `manureOverflowMarks`, cleared when level drops to ≤ 90% capacity) (`:572-623`, `:690-699`). Windrow temperature is drawn from `bernoulli`/`uniform` on the `manure.compost` stream; a windrow cures when `turnCount ≥ 3 && age ≥ 60` (`:626-677`).
- **Scheduler/Night caller:** `createFinanceSystem().run` only acts when `clock.phase === 'night'` and calls `advanceManureStorageNight(next, ctx.clock, ctx.seed)` at `finance-system.ts:186`, after `statusNoticesNight` and before `advanceMarketRhythmNight`. `structuresWearNight` decays facility condition at `:161`.
- **Persisted state and invariants:** updated `facility.levelKg`, `windrow.temperatureC/cured/curedOn*`, `massLedger.filledKg/clampLossKg`, `manureStorageLastHerdKg`, `manureOverflowMarks` (`manure-storage.ts:678-700`). `assertManureStorageMassConservation` enforces `Σ levelKg ≈ filled − applied − hauled − windrowFeed − clampLoss` and collection caps (`manure-invariants.ts:338-375`), run every tick (`tick.ts:109-118`) and again in `invariants-extra.ts:1398-1401`.
- **Observation/alert:** `manureAlerts` emits `manure:full`, `manure:unsafe_freeboard` (via `manureStorageSafe`), `manure:reconciliation`, `manure:mmp_overdue`, `manure:cured`, `manure:turn_due` with `enablingTool` (`manure-storage.ts:1185-1268`); joined into observation at `observe-views.ts:5062`. Notice `MANURE_OVERFLOW` maps to `manage_manure` (`observe-alerts.ts:4512`).
- **Ledger/NAV settlement:** overflow fine posts `fines` debit/`cash` credit via `pay` (`manure-storage.ts:593-599`); cure posts accumulated labour wages once (see CW-01) (`:657-668`). Facility value in NAV is registration cost × condition (`scoring-nav-helpers.ts:46-58`), and condition decay is live on Night.
- **Exact source symbol:** `manure-storage.ts#dailyManureKg`, `#manureReconciliation`, `#advanceManureStorageNight`; `finance-system.ts#createFinanceSystem`; `state/manure-invariants.ts#assertManureStorageMassConservation`.
- **Findings:** CW-01 (Med, cure labour), CW-05 (Low, NAV). No defect in fill/clamp itself found.
