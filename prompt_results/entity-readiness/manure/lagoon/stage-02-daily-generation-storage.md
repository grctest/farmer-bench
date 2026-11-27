# Stage 02 — Daily generation and storage dynamics — manure lagoon

Gate classification: **Executed Pass; Effective Partial (F-03, F-17, F-18)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: per-head generation authority | `manure-storage.ts#dailyManureKg:336-344`; `calibrated-livestock.ts#manureForDays:116-124` |
| source-verified: Night uses herd delta divided across facilities | `manure-storage.ts#advanceManureStorageNight:367-377` |
| source-verified: largest fine applied when over capacity | `manure-storage.ts:382-390` with `MANURE_STORAGE_KINDS.lagoon.overflowFineCents = 18_000` |
| source-verified: level clamped and notice deduped | `manure-storage.ts:393-409`, `core/ids.ts#uniqueNoticeId` |
| source-verified: live caller | `finance-system.ts:147` |
| source-verified: no year-boundary reset of hauls | `manure-storage.ts:439-450` |

## Full implementation trace

Public tool/action: none for the Night fill; `manage_manure action:status` is the read side.

Schema/registration: seed flows from `session.run.seed` into `advanceManureStorageNight(next, ctx.clock, ctx.seed)`.

Availability: requires a registered facility; absent seam is a no-op.

Handler → engine mutation: `generation = max(0, herdKg − manureStorageLastHerdKg)/facilities.length`; `drawdown = appliedTodayKg/n`; `levelKg = clamp(before + generation − drawdown)`. Over capacity: `pay()` posts 18,000¢ `fines`/`cash` per over-capacity night and emits `MANURE_OVERFLOW`; level is clamped, so excess mass vanishes with no spill record. Windrows cure on `turnCount ≥ 3` and age ≥ 60. Stamps last-herd snapshot.

Scheduler/Night: `tick.ts#runTick:99-105` → finance system → `finance-system.ts:147`, after lending sweeps.

Observation/alert: status `dailyGenerationKg`/`levelKg`/`daysToFull`; `manureAlerts` fill/cured.

Ledger/NAV/settlement: fine posted once per night, cash from ledger; no NAV liability for pending overflow.

Invariants: `levelKg ≤ capacityKg` each tick; `manureStorageLastHerdKg` is not cross-checked against `herdManureKg`.

Evidence class: source-verified; no runtime probe.

## Conclusion

Nightly movement is live and persists. The status readout's daily-generation estimate differs from the Night delta, and repeated overflow posts the largest fine every night while discarding the excess mass, so neither mass nor cost is fully conserved.
