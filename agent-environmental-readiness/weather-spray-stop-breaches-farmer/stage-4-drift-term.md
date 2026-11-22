# Stage 4 — Drift term

Question: does droplet deposition **physically cause violations**, and do the ticket's drift terms change that? **Half yes, half no.** The deposition geometry is genuinely live and settles real consequences; the ticket-specific drift term and the wind-scaled setback helper are dead duplicate paths.

## What works

- `driftDepositionFactor` (`src/farmbench/engine/weather.ts:803-833`) is real physics: it returns 0 for a target inside the buffer or upwind (`alignment > 60`, `:820-824`), then scales `cos²(alignment) × distanceDecay × (0.4 + 0.6·windPush)` into `[0,1]` (`:825-832`). `bearingDifferenceDeg` (`:788-796`) supplies the angle. [[lat.md/weather#Field weather]]
- **Live use 1 — efficacy loss.** `applySprayWorkOrderCore` (`src/farmbench/engine/crop-operations.ts:586-593`) computes a downwind target at `2×labelBufferM` and calls `driftDepositionFactor`; the result is passed as `driftFactor` into `sprayCoverageEfficacy` at `:617-623`, which subtracts `Math.max(0, driftFactor) * 0.15` from retained efficacy (`src/farmbench/engine/crop-interventions.ts:193-199`). Windier, downwind drift therefore measurably reduces pest control at settlement.
- **Live use 2 — neighbour complaints.** `applySprayDriftComplaints` (`crop-interventions.ts:215-292`) calls `driftDepositionFactor` per sensitive neighbour (`:261-268`), rolls on the `weather` stream (`:270-277`), and posts `recordNeighbourComplaint` plus a `SPRAY_DRIFT_COMPLAINT` notice (`:278-289`). It is called from the live spray loop at `crop-operations.ts:737-744`. [[lat.md/community-welfare#Community standing]]
- A cover factor exists and is live: `sprayGuardCoverFactor` halves complaint odds for a same-day `spray_guard` assignment (`crop-interventions.ts:236-242`, `:277`). [[lat.md/engine-support#Timing and task assignment]]

## What is broken or missing for an AI agent

- **F-03 — the ticket drift term is dead.** `applySprayTicketDriftTerm` (`src/farmbench/engine/spray-ticket-terms.ts:167-194`) and `sprayTicketDriftMultiplier` (`:148-164`) compute a multiplier from `SPRAY_TICKET_COMPLETE_DRIFT_FACTOR = 0.5` (`:43`), `SPRAY_TICKET_SPECIFIED_DRIFT_FACTOR = 0.75` (`:46`) and `VAGUE_HOURS_MULTIPLIER` (`:162`). No production caller: the live complaint path uses `sprayGuardCoverFactor`, **not** the ticket multiplier, and ignores `mapRef`, `bufferM`, `rateCardId` and `readBack` entirely. A carefully written ticket with confirmed read-back does **not** halve drift liability in the running season. [[lat.md/compliance-trade#Application label checks]]
- **F-04 — wind-scaled setbacks are dead.** `driftSetbackDistanceM` (`src/farmbench/engine/weather.ts:836-847`, `baseBufferM + max(0, windMs-5)*6`) has no callers (only its definition and a mention in `prompts/85-spray-ticket-writer-farmer.md:38`). Both live call sites use the static label buffer `CROP_PROTECTION_LABELS[productId]?.bufferM` (`crop-operations.ts:578`, `crop-interventions.ts:234`), so a windier day does not widen the no-spray setback even though the helper says it should.
- **F-05 — deposition is decoupled from the stop rule.** The efficacy/complaint math uses `fieldWeather` at completion, but there is no link between the computed deposition and the ticket cutoff: a ticket whose `stopRule.rainRisk`/`windKphMax` would have prevented the pass is not consulted. Drift violations and stop breaches are two unrelated subsystems.
- **F-06 — deposition is invisible to the agent.** No observation field reports the computed deposition factor or predicted complaint risk; the agent cannot see that the wind is pushing droplets toward a neighbour until the notice appears.

## How to fix

1. Route the ticket through the live complaint path: in `src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints`, multiply the roll threshold by `sprayTicketDriftMultiplier({...})` (or accept the already-computed `probability` from `applySprayTicketDriftTerm`) so complete+read-back tickets actually halve odds. Pass `effectData` through (it is already available at `:219`).
2. Replace `label.bufferM` with `driftSetbackDistanceM({ baseBufferM: label.bufferM, windMs: local.windMs })` at `crop-operations.ts:578` and `crop-interventions.ts:234`, and retune the label checker to use the same dynamic buffer so one setback governs both.
3. Expose `driftFactor` / `predictedComplaintRisk` in `buildObservation` alongside the stop view (stage 1), with an `enablingTool` pointing to a `manage_sprayer`/buffer action.
4. Add a seeded test asserting that a complete ticket with read-back yields fewer complaints than a blank ticket under identical wind, and that higher wind widens the effective buffer.

## Evidence

`src/farmbench/engine/weather.ts:788-796,803-833,836-847`; `src/farmbench/engine/crop-operations.ts:571-593,617-623,737-744`; `src/farmbench/engine/crop-interventions.ts:193-199,215-292`; `src/farmbench/engine/spray-ticket-terms.ts:43,46,148-194`; `prompts/85-spray-ticket-writer-farmer.md:38`. Runtime probe unavailable (environment EIO), see folder README.
