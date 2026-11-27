# Stage 4 — Compounding (fully functional under realism_v1)

The Night compounding path is fully wired: geometric fine with a cap, cash clamp, neighbour complaint and a seeded filth-route outbreak on an isolated stream, invoked from the finance Night close.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | constants `DISPOSAL_COMPOUND_BASE_CENTS=1500`, `GROWTH_PER_LATE_DAY=1.5`, `CAP_CENTS=30000`, `OUTBREAK_PER_LATE_DAY=0.03`, `OUTBREAK_CAP=0.25` (`livestock-husbandry.ts:1404-1411`) |
| Reachable | Pass | source-verified | gate `rulesetId === 'realism_v1' \|\| enableDisposalCompounding === true` (:1496) |
| Executed | Pass | source-verified | `disposalCompoundingNight` `src/farmbench/engine/finance/lifecycle-night.ts:47` → `advanceDisposalCompounding`; `finance-system.ts:136` calls it in the Night close |
| Effective | Pass | source-verified | double-entry fine `fines debit / cash credit`, clamped to `max(0, cashCents)`; `recordNeighbourComplaint`; outbreak sets `disease:{pathogen:'enteric',severity:0.4,daysRemaining:14,quarantined:false}` |
| Observable | Pass | source-verified | notice `NOTICE-DISPOSAL-${herdId}-${year}-${day}` appended once if absent |
| Settled/durable | Pass | source-verified | balanced posting; cash recomputed by `applyEffects`/ledger |
| Repeatable | Pass | source-verified | outbreak draw on `disposal.avian` stream at index 0 with entity coordinate |

## Trace

For each herd, `staleDisposalClock(herd, clockOrdinal)` returns daysLate; `disposalCompoundCharge(daysLate)` returns `fineCents = min(cap, round(base*growth^late))` and `outbreakProbability = min(0.25, 0.03*late)`. At 1 day late the fine is 2,250c; the 30,000c cap binds at roughly day 9; outbreak probability reaches 0.25 at day 9. The draw uses `uniform(seed,'disposal.avian',clock.day, rngPhaseCoordinate(clock.yearIndex, clock.phase, 'outbreak', herdId), 0)` and only fires when the herd has no disease. `standard` returns state unchanged (byte-identical flat path).

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Live Night caller | source-verified | `lifecycle-night.ts:14,47-51`; `finance-system.ts:32,136` |
| Isolated RNG stream | source-verified | `uniform(...,'disposal.avian',...)` :~1550 |
| Balanced post and cash clamp | source-verified | `advanceDisposalCompounding` :~1520 |
| Cap arithmetic | source-verified (derived) | constants above |

No finding at this stage. No runtime probe.
