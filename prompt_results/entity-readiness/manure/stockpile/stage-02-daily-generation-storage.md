# Stage 02 — Daily generation and storage dynamics — manure stockpile

Gate classification: **Executed Pass; Effective Partial (F-03, F-17, F-18)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: calibrated per-head rate | `manure-storage.ts#dailyManureKg:336-344`; `calibrated-livestock.ts#manureForDays:116-124` |
| source-verified: Night uses herd delta / facility count | `manure-storage.ts#advanceManureStorageNight:367-377` |
| source-verified: smallest overflow fine applied per over-capacity night | `manure-storage.ts:382-390`, `MANURE_STORAGE_KINDS:40-44` |
| source-verified: clamp + deduped notice | `manure-storage.ts:393-409` |
| source-verified: live Night caller | `finance-system.ts:147` |
| source-verified: hauls retained across year | `manure-storage.ts:439-450` |

## Full implementation trace

Public tool/action: none for the fill mutation; `manage_manure action:status` read.

Schema/registration: seed threaded via `advanceManureStorageNight(next, ctx.clock, ctx.seed)`.

Availability: requires a registered facility; absent seam no-op.

Handler → engine mutation: herds accrue `manureKg` in `livestock.ts#updateLivestock:307` from `manureKgPerHead` (`livestock-tick.ts:1272`); Night computes delta generation, subtracts `appliedTodayKg`, clamps level, charges 8,000¢ per overflow night with `MANURE_OVERFLOW` notice, cures windrows at 3 turns/60 days, stamps `manureStorageLastHerdKg`.

Scheduler/Night: `tick.ts#runTick:99-105` → finance system → `finance-system.ts:147`.

Observation/alert: status `dailyGenerationKg`/`daysToFull`; `manureAlerts` fill/cured.

Ledger/NAV/settlement: balanced fine posting with cash from ledger; no NAV liability.

Invariants: `levelKg ≤ capacityKg` per tick; mass discarded on overflow.

Evidence class: source-verified; no runtime probe.

## Conclusion

Nightly fill is live and persists; the status estimator differs from the Night delta and overflow mass is discarded after the fine, so exact mass conservation is not maintained.
