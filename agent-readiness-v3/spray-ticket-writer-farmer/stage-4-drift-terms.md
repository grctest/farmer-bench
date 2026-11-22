# Stage 4 - Drift terms

**Question:** does a ticket's drift terms price downwind exposure differently from a blank ticket?

## Intended behavior

`lat.md/compliance-trade#Application label checks` says `applySprayTicketDriftTerm` and `priceSprayStopBreach` charge drift and stop-rule breaches from `SPRAY_TICKET_PRECISION_FIELDS`. `lat.md/crop-operations#Interventions` says `applySprayDriftComplaints` grades spraying, and `lat.md/community-welfare#Community standing` says `driftComplaintRisk` raises complaints by neighbour sensitivity and distance. `lat.md/weather#Field weather` points to `driftSetbackDistanceM` and `driftDepositionFactor` for downwind drift. The intended loop: a complete ticket with a confirmed read-back halves complaint odds, a specified ticket without read-back keeps three quarters, and a vague ticket carries a rework multiplier; a tight ticket buffer should shrink the exposed swath.

## What works now

- The pricing helpers are fully implemented and correct in isolation (`src/farmbench/engine/spray-ticket-terms.ts:148-194`). Direct seed-1 probe on a base complaint probability of 0.4: complete ticket with read-back gives `multiplier 0.5, probability 0.2`; blank vague ticket gives `multiplier 1.5 (VAGUE_HOURS_MULTIPLIER), probability 0.6`. `SPRAY_TICKET_COMPLETE_DRIFT_FACTOR = 0.5` and `SPRAY_TICKET_SPECIFIED_DRIFT_FACTOR = 0.75` are declared at `:43-46`.
- Real drift complaints are produced at settlement by `src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints` (`:215-292`): per sensitive neighbour it computes `driftDepositionFactor` from seeded field weather and bearing, rolls on the `weather` stream, calls `recordNeighbourComplaint` (standing -12) and emits `NOTICE-SPRAY-DRIFT-*`. Seed-1 probe: both a ticketed and a blank spray produced exactly one apiary complaint, apiary standing 50 to 38, and identical notice ids.
- `src/farmbench/engine/weather.ts#driftDepositionFactor` (`:801`) is genuinely used by both the efficacy path (`crop-operations.ts:582-589`) and the complaint path (`crop-interventions.ts:261-268`), so downwind geometry is live.

## What is broken or missing now

1. **The ticket multiplier is never applied (F-02/F-04).** `applySprayTicketDriftTerm` has zero callers in `src/`. `applySprayDriftComplaints` thresholds on `factor * 1.5 * driftCover` (`crop-interventions.ts:277`), where `driftCover` comes from `sprayGuardCoverFactor` for a same-day `spray_guard` chore (`:236-242`) - not from ticket completeness. There is no call path that feeds a ticket-derived probability into the complaint roll.
2. **Ticket `bufferM` is ignored.** The effective setback is hardcoded to the product label: `crop-operations.ts:574` `const labelBufferM = label?.bufferM ?? 0` and `crop-interventions.ts:234` `CROP_PROTECTION_LABELS[effectData.productId]?.bufferM ?? 0`. The `bufferM` stored on `effectData` is never read, so writing a 30 m buffer on a product whose label says 15 m changes nothing. Seed-1 probe: a ticket with `bufferM: 30` was rejected by schema; even if accepted, neither call site would use it.
3. **`driftSetbackDistanceM` and `driftComplaintRisk` are dead.** Both documented helpers (`weather.ts:834`, `community.ts:215`) have no callers in `src/` or `tests/` (code-read), so the agent-facing "downwind exposure = setback x sensitivity x distance" story has no implementation behind it.
4. **Complaints are identical for precise and blank tickets.** The seed-1 two-run comparison (same seed, rate, machine, day, neighbours; only ticket/instruction differing) returned `complaints: [["neighbour-apiary",1]]` and `standing: apiary 38` in both cases. Ticket precision buys no drift discount.

## Exact fixes

- Give `src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints` an optional `complaintMultiplier` (or `baseProbability`) parameter and multiply the per-neighbour roll threshold at `:277` by it. In `src/farmbench/engine/crop-operations.ts:718-725`, compute `applySprayTicketDriftTerm({ baseProbability: 1, fieldId, zoneId, effectData, instructionText: order.instructionText })` and pass `multiplier` into `applySprayDriftComplaints`. Keep the existing `driftCover` path as an independent multiplier.
- Change both buffer lookups to `effectData.bufferM ?? label.bufferM ?? 0` so a ticket's tighter setback actually shrinks the exposed swath. `SprayEffect`/`WorkOrderEffectData` already carry optional `bufferM` (`src/farmbench/engine/scheduler/work-orders.ts:152`).
- Replace the ad-hoc geometry with `driftSetbackDistanceM` and seed the base complaint probability from `driftComplaintRisk(state)`, then let the ticket multiplier scale it; this makes the documented helpers live and gives `lat.md/community-welfare#Community standing` a concrete settlement path.
