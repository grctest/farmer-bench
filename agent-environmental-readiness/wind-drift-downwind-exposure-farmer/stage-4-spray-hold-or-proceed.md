# Stage 4 — Spray decision: can the agent hold or proceed on drift risk?

The persona wants to hold a spray order when computed drift risk is high and proceed when it is low. **No usable hold/proceed gate exists.** The live label check is a binary, advisory-only warning, and the entire ticket stop-rule mechanism that could implement a wind cutoff is dead code.

## What works

- `createSprayWorkOrder` routes through `applySprayLabelChecks` (`src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks:85-213`), which runs the full label engine: `checkApplicationLabel` (`:166`) and `applicationViolationReasons` (`:167`). Each cut is recorded as a priced compliance violation and a warning string (`:177-187`). DRIFT_OFF_TARGET and WIND_SPEED map to the `spray_drift` violation kind (`:21-23`, `:57-59`).
- `windTowardSensitive` is direction-derived rather than hardcoded: `nearestSensitiveNeighbour` supplies a neighbour bearing (`:128-138`) and `directionDelta <= 45` decides the boolean (`:139-149`). `driftOffTarget` (`application-constraints.ts:282-288`) then fires when that boolean is true and wind ≥ `DRIFT_MIN_WIND_MPH = 5` (`:17`); `checkApplicationLabel` uses it at `:350-355`. [[lat.md/compliance-trade#Application label checks]]
- Work orders genuinely bind machine/operator or queue, and settlement consumes inventory and posts a ledger entry (`crop-operations.ts:465-520`); [[lat.md/scheduler#Work orders]] plumbing is real.

## What is broken or missing for an AI agent

- **F-04 — the drift gate is binary and advisory-only.** `driftOffTarget` is `windTowardSensitive && windMph >= 5` — a boolean plus one threshold, with no distance or degree terms. `applySprayLabelChecks` only *records violations*; it does not reject or hold the order. In `standard` the only blocking reasons are `PHI`, `REI`, `PLANT_BACK`, `BUFFER` (`work-order-label-checks.ts:226-227`); DRIFT_OFF_TARGET and WIND_SPEED are deliberately "book but warn." The agent cannot hold a spray on drift risk — it can only accept a warning that will be priced later. [[lat.md/compliance-trade#Application label checks]]
- **F-04 — the whole-field path cannot even fire the BUFFER block.** `conditions` in `applySprayLabelChecks` (`:147-163`) omits `distanceToSensitiveM`, so `bufferMet` returns true unconditionally (`application-constraints.ts:182`) and `complaintLikely` (`:291-301`, itself dead) would also return false. The one blocking setback cut is unreachable in the default ruleset.
- **F-04 — the ticket hold/proceed tree is dead.** `weatherForSprayStop` (`spray-ticket-terms.ts:226-238`), `sprayStopBreach` (`:241-258`, compares `windKphMax`/`rainRisk`), `priceSprayStopBreach` (`:266-316`), `sprayTicketDriftMultiplier` (`:148-164`) and `applySprayTicketDriftTerm` (`:167-194`) have **no callers** anywhere in `src/`. The exact mechanism that would let an agent encode "stop if wind > X toward the neighbour" is never invoked; `priceSprayStopBreach` would route into `applySprayDriftComplaints` (`:302`) if called, but it is not. [[lat.md/compliance-trade#Documents and label constraints]]
- **F-02 — `complaintLikely` is dead too.** `application-constraints.ts#complaintLikely:291-301` would return a boolean from wind-toward + ≥5 mph + `distance < 2*bufferM` — another coarse gate — but has no production caller (exported only via `public/engine.ts:382` and `api-manifest.json:360`).
- **F-05 — day mismatch.** The gate evaluates wind at `state.clock.day` (creation, `work-order-label-checks.ts:105`) while settlement evaluates at `appliedAt`/`completedClock.day` (`crop-interventions.ts:228-233`), so a queued order can be green-lit on one day's wind and settled on another's.

## How to fix

1. Add a `driftHold` decision to `applySprayLabelChecks` that consumes a continuous risk (e.g. `driftDepositionFactor` to the nearest downwind neighbour plus wind-scaled setback) and returns `code: 'DRIFT_HOLD'` with `enablingTool: 'reschedule'`/`'start_work_order'`; make it a real rejection in `standard`, not a warning, unless an explicit `driftOverride` is supplied.
2. Wire the stop-rule tree: call `priceSprayStopBreach` (or a slimmed `sprayStopBreach` check) from `applySprayWorkOrderCore` at `crop-operations.ts:566` so a parsed `stopRule.windKphMax` actually gates settlement; make the `stopCostHours` a real labour/fuel charge rather than a return-only field.
3. Populate `distanceToSensitiveM` in `applySprayLabelChecks` from `nearestSensitiveNeighbour` distance so `BUFFER` can block, and compare it to the wind-scaled setback from F-01.
4. Pass the completed-day weather into both the creation check and settlement, or re-validate at activation and emit a `DRIFT_REVALIDATED` notice when wind changes across days.
5. Replace or delete `complaintLikely` so one continuous risk helper drives both the hold decision and the complaint roll.

## Evidence

`src/farmbench/tools/work-order-label-checks.ts:12,21-23,57-59,85-213,226-227,147-163,319-320,346`; `src/farmbench/engine/application-constraints.ts#driftOffTarget:282-288`, `#complaintLikely:291-301`, `DRIFT_MIN_WIND_MPH:17`, `#checkApplicationLabel:350-355`; `src/farmbench/engine/spray-ticket-terms.ts:148-194,226-316` (all no callers); `src/farmbench/engine/crop-operations.ts:465-520,566-601`; `src/farmbench/engine/crop-interventions.ts:228-233`. [[lat.md/tool-domains#Work-order tools]] [[lat.md/compliance-trade#Application label checks]]
