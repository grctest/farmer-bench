# Stage 4 - Compounding

Do Night fines, the cap, neighbour complaints, outbreak probability, cash clamping and ruleset behaviour work as described?

Evidence class: **source-verified**. Runtime **not re-probed**.

## Trace

| Gate | Caller | Handler / engine | Price | Cap | Idempotency | Neighbour | Outbreak | Cash | Exact symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Night entry | `createFinanceSystem` -> `disposalCompoundingNight` (after inspection lottery) | `advanceDisposalCompounding(state, clock, seed)` | `disposalCompoundCharge(daysLate)` = min(30,000, round(1,500 * 1.5^late)) | `DISPOSAL_COMPOUND_CAP_CENTS` = 30,000 | `extendedSystems.disposalCompoundedMovementIds`, key `DISP-<herd>-<movement>` (`disposalSettlementKey`) | `nearestSensitiveNeighbour ?? neighbours[0]` -> `recordNeighbourComplaint` | `uniform(seed, 'disposal.avian', day, rngPhaseCoordinate(...), 0) < outbreakProbability` (0.03/late day, cap 0.25) -> `disease {pathogen:'enteric', severity:0.4, daysRemaining:14, quarantined:false}` | `payOrAccrue(..., 'fines', cents)` clamps to available cash and accrues the rest | `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding`, `#disposalCompoundCharge`, `#DISPOSAL_COMPOUND_CAP_CENTS`, `#DISPOSAL_COMPOUND_PATHOGEN` | source-verified |
| Night wiring | `src/farmbench/engine/finance/lifecycle-night.ts#disposalCompoundingNight` -> `src/farmbench/engine/finance-system.ts#createFinanceSystem` | - | - | - | - | - | - | - | same | source-verified |
| Stream | `RNG_STREAMS` includes `disposal.avian` | `src/farmbench/core/rng.ts#RNG_STREAMS` | - | - | isolated stream | - | - | - | same | source-verified |
| Ruleset gate | - | none at the current owner: no `rulesetId` read in `advanceDisposalCompounding` or `disposalCompoundingNight`; the only ruleset is `realism_v1` (`resolveRunConfig`) | - | - | - | - | - | - | `src/farmbench/engine/run-config.ts#resolveRunConfig` | source-verified |
| Preview | `get_herd_status` | `disposalCompoundingPreview` | same charge | same cap | read-only | - | `entericPressure` | - | `src/farmbench/engine/livestock-husbandry.ts#disposalCompoundingPreview` | source-verified |

## Assessment

Wiring is live and double-entry: the charge posts to `fines` against `cash` through `payOrAccrue`, which clamps the cash leg and accrues the unpaid remainder, so the ledger stays balanced under a cash shortage. The outbreak draws only on the isolated `disposal.avian` stream. Neighbour standing moves through the complaint path.

Two source-verified defects:

1. **F4 (Medium): compounding is one-shot per death, not nightly.** After the first charge the death keys are added to `disposalCompoundedMovementIds` (lines 1754-1763) and the next Night skips the herd when every key is settled (line 1701). `daysLate` is measured from the **newest** outstanding death (line 1575), so an additional death *resets* lateness downward. In ordinary play a single carcass charges once at `daysLate = 1` (2,250 cents); the 1.5x growth and the 30,000 cap are unreachable except for a backdated movement. `disposalClock` (the fine decision) repeats the same newest-death metric.
2. **F8 (Low): stale gate comment.** `disposalCompoundingNight`'s doc says "realism-gated inside" (`src/farmbench/engine/finance/lifecycle-night.ts`), but no gate exists at the current owner. The prior DS-03 claim (hidden `realism_v1` gate) is **not reproducible** in current source; the remaining drift is the comment. Since `resolveRunConfig` always returns `realism_v1`, there is no standard-ruleset neutrality question left to test.
