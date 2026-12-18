# Stage 2 — Daily generation and storage dynamics (`mmp`)

**Verdict: Fully functional (source-verified).** Manure mass is generated from a single herd pool, filled into priced facilities at Night, capped by headroom, fined once on overflow, and persisted across ticks and year rollovers. Both the estimator label and the Night-fill authority are disclosed. No runtime probe was performed; no open finding is specific to this stage.

**Evidence frame:** seed `1`, `standard`, default opening, 365-day horizon (recorded). All current statements **source-verified**.

## Evidence matrix

| Gate | Claim / source symbol | Evidence class |
|---|---|---|
| Exposed | `manage_manure action:status` (`tools/registry/manure-storage.ts:210-260`) publishes `dailyGenerationKg`, `generationEstimator`, `nightFillKg`, `nightFillEstimator`, facility fill/freeboard/daysToFull, `mmpCadence`, alerts | source-verified |
| Reachable | `manage_manure` domain `field_work`, phase `M/A/E`, closed schema admits `action: 'status'` with no extra required keys (`:120-176`); registration requires cash ≥ registration cost (`manure-storage.ts:367-370`) | source-verified |
| Executed | `advanceManureStorageNight(state, clock, seed)` called from `finance-system.ts:186` inside the Night composer (`:160-193`); reachable from `tick.ts#runTick:83-120` | source-verified |
| Effective | `manureReconciliation(state).fillKg = max(0, herdKg − lastHerdKg)` (`manure-storage.ts:447-466`); headroom = Σ(capacity − level); `acceptedKg = min(generation, headroom)`; `clampLossKg = generation − accepted` (`:568-579`); overflow fine from `MANURE_STORAGE_KINDS[kind].overflowFineCents` (`:590-617`) | source-verified |
| Observable | `manureAlerts` freeboard/near-full/reconciliation alerts (`manure-storage.ts:1169-1224`); `buildObservation.manureReadiness` per-facility `fillPct`, `freeboardKg`, `daysToFull`, `overflowFineCents`, `massLedger` (`observe.ts:3847-3934`); `scout_field.manureStorage` (`tools/registry/field-work.ts:973-985`) | source-verified |
| Settled | Overflow fine posts `fines` debit / `cash` credit via `pay` (`manure-storage.ts:593-599`, `pay:252-298`); compensation labour posts `labor`/cash (`:660-667`) | source-verified |
| Durable | `assertManureStorageMassConservation`: `filledKg − appliedKg − hauledKg − windrowFeedKg − clampLossKg ≈ Σ levelKg` (`state/manure-invariants.ts:322-356`); `assertManureStorageState` bounds levels, condition and caps (`invariants-extra.ts:1376-1465`); `manureStorageLastHerdKg` restamped to live herd pool each Night (`manure-storage.ts:693-700`) | source-verified |

## Complete trace

- **Public tool/action + exact schema.** `manage_manure action:status|verb:status` — only `action`/`verb` required; `MANURE_ARG_SCHEMA` also declares `facilityId`, `kind`, `capacityKg`, `kg`, `distanceKm`, `feedstockKg`, `windrowId`, `fieldId`, `dry_run` with `additionalProperties: false` (`tools/registry/manure-storage.ts:36-48,130-176`).
- **Registration / availability predicate.** Single `manage_manure` entry at order 19.1, domain `field_work`, phase `M/A/E`; `field_work` is a `DRY_RUN_DOMAINS` member (`tools/registry.ts:235-247`), so `dry_run` is admitted.
- **Handler.** `status` reads `dailyManureKg(state)` and `manureReconciliation(state).fillKg`, labels them `calibrated_per_head` vs `herd_pool_delta`, and lists windrows/hauls/cadence (`tools/registry/manure-storage.ts:210-260`).
- **Engine mutation.** `dailyManureKg` sums `manureForDays(calibratedSpecies, head, 1)` over herds (`manure-storage.ts:300-315,528-536`). `advanceManureStorageNight` draws today's applications (`appliedTodayKg:539-556`, skipping `storageDrawn` records), fills from the herd delta, distributes proportionally to headroom, charges a once-per-facility overflow fine with a `MANURE_OVERFLOW` notice keyed by `uniqueNoticeId`, cures compost after `COMPOST_TURNS_REQUIRED=3` turns and `COMPOST_CURE_DAYS=60` days, and closes the loop by setting `manureStorageLastHerdKg = herdManureKg(afterOverflow.state)` (`:559-701`).
- **Scheduler / Night.** `finance-system.ts#createFinanceSystem` calls `advanceManureStorageNight(next, ctx.clock, ctx.seed)` at `:186`, after `advanceAdviceNight` and before `advanceMarketRhythmNight`; `tick.ts#runTick` runs the finance slot in canonical order and then `assertSummaryInvariants` and `assertStateInvariants` (`:102-118`).
- **Persisted state / invariants.** `ManureStorageState.facilities[].levelKg`, `massLedger`, `manureStorageLastHerdKg`, `manureOverflowMarks`; invariants at `state/manure-invariants.ts:322-375` and `invariants-extra.ts:1376-1465`. Capacity `MAX_MANURE_FACILITIES = 12` and per-kind fines 12,000/18,000/8,000¢ (`manure-storage.ts:89-93,111`).
- **Observation / alert.** `manureAlerts` (`manure-storage.ts:1169-1268`) is consumed by `observe-views.ts:5062` inside `buildObservation` and by `manage_manure action:status`; enabling tool `manage_manure`; overflow code maps to `manage_manure` at `observe-alerts.ts:4512`.
- **Ledger / NAV.** Overflow and cure-labour postings are balanced via `pay`/`postLedgerEntry` (`ledger.ts:150-190`); facility value enters NAV `structures` once at `scoring.ts:789-796`; `manureFacilityNavValueCents` derates by condition (`scoring-nav-helpers.ts:46-58`).

## Boundary checks

- A negative herd delta cannot mint storage volume: `fillKg` is clamped at zero (`manure-storage.ts:464`).
- Same-day applications are not double-debited: `appliedTodayKg` skips records stamped `storageDrawn` (`:545-552`).
- Overflow fine is once-per-facility via `manureOverflowMarks`, cleared only when freeboard recovers (`:590-623`).
- Winter/condition price separation: `effectiveAnimalUnits` drives MMP filing; `animalUnitCapacity` (design + storage) drives the winter gate (`manure-management.ts:238-249`, `tools/registry/manure.ts:332,466-468`).
