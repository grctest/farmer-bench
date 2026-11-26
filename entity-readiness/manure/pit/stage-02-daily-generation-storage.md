# Stage 02 — Daily generation and storage dynamics — manure pit

Gate classification: **Executed Pass; Effective Partial (F-03, F-17, F-18); Durable Partial (F-08)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: `dailyManureKg` sums calibrated per-head rates | `engine/manure-storage.ts#dailyManureKg:336-344`, `engine/calibrated-livestock.ts#manureForDays:116-124` |
| source-verified: Night fill uses herd-pool delta, not `dailyManureKg` | `manure-storage.ts#advanceManureStorageNight:367-377` |
| source-verified: live Night caller | `engine/finance-system.ts:147` |
| source-verified: overflow fine from state-derived kind | `manure-storage.ts:382-390`, `MANURE_STORAGE_KINDS:40-44` |
| source-verified: balance clamped to capacity after fine | `manure-storage.ts:409` |
| source-verified: notice deduped by `uniqueNoticeId` | `manure-storage.ts:393-407`, `core/ids.ts#uniqueNoticeId` |
| source-verified: no reset of `hauls`/facilities at year boundary | `manure-storage.ts:439-450` keeps `hauls: current.hauls` |
| source-verified: status readout uses a different estimator | `tools/registry/manure-storage.ts:74` vs `:371-377` engine fill |

## Full implementation trace

Public tool/action: `manage_manure action:status` (read); the mutation itself is not an agent action — it is a Night system.

Schema/registration: no tool arg drives generation; seed is threaded from `session.run.seed` through the finance Night context into `advanceManureStorageNight(next, ctx.clock, ctx.seed)`.

Availability: requires a registered facility; `advanceManureStorageNight` returns `state` unchanged when `manureStorage` is absent or `facilities.length === 0`.

Handler → engine mutation: none synchronously. Night computes `herdKg = herdManureKg(state)` (sum of `herd.manureKg`, which the livestock tick accrues in `engine/livestock.ts#updateLivestock:307` via `manureKgPerHead` supplied at `livestock-tick.ts:1272`), `generation = max(0, herdKg − lastHerdKg)/facilities.length`, `drawdown = appliedTodayKg/n`, then `levelKg = clamp(before + generation − drawdown)`. Over capacity: posts `overflowFineCents` to `fines`/`cash`, emits `MANURE_OVERFLOW` notice, clamps level to capacity. Windrows cure if `turnCount ≥ 3` and age ≥ 60. Stamps `manureStorageLastHerdKg = herdKg`.

Scheduler/Night: `tick.ts#runTick` → finance system → `finance-system.ts#runFinanceNight` at `:147`, after `interestAccrualNight`/`settlementSweepsNight`/`covenantsNight` and before `advanceMarketRhythmNight`.

Observation/alert: `status` exposes `dailyGenerationKg`, `levelKg`, `daysToFull`; `manureAlerts` at ≥0.8 fill or ≤7 days.

Ledger/NAV/settlement: overflow fine is a balanced `postLedgerEntry` (`fines` debit, `cash` credit) with cash recomputed; NAV drops by the fine with no offsetting liability bucket.

Invariants: `levelKg ≤ capacityKg` is enforced each tick, so clamped mass is not persisted as over-capacity; overflow mass is discarded without a spill record.

Evidence class: source-verified; no runtime probe.

## Conclusion

Nightly fill/fine/cure persists across a tick because `runTick` calls `assertStateInvariants` after all systems. Two qualifications: the status "daily generation" figure uses a different estimator than the Night delta, and the `hauls` array never resets, so a second season inherits the first season's haul count.
