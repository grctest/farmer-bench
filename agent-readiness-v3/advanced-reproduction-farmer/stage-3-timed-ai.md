# Stage 3 — Timed AI

## Intended behavior

`lat.md/livestock-systems.md#Advanced reproduction`: `advanceReproductionNight` resolves timed AI at Night using `conceptionProbability` on the `breeding.conception` stream. `lat.md/livestock.md#Herds` describes Night passes over herd state; `lat.md/simulation.md` (Tick ordering) fixes the settlement order.

## What works now

- The stream exists: `'breeding.conception'` is a canonical `RNG_STREAMS` entry (`src/farmbench/core/rng.ts:7-87`, line 45), and `advanceReproductionNight` draws `uniform(seed, 'breeding.conception', protocol.aiDay, phase, 0)` with a per-herd phase coordinate (`src/farmbench/engine/advanced-reproduction.ts:190-221`).
- `conceptionProbability({semenSku:'standard', heatDetection:'synchronized'})` returns `0.646` (`SEMEN_CONCEPTION.standard = 0.68` × `HEAT_DETECTION.synchronized = 0.95`, `src/farmbench/engine/livestock-ration.ts:384-402`, `:411-441`); efficacy multiplies this to `0.678`/`0.646`/`0.711` for ovsynch/presynch/co_synch.
- The Night pass is wired: `runNightDomainPasses` calls `advanceReproductionNight(next, clock, seed)` (`src/farmbench/engine/labor-system.ts:534-556`, line 544). Probe: an ovsynch booked day 1 was `completed:false` through day 11 and became `completed:true` on Night day 11 (clock day 12).
- On success the protocol is marked `succeeded:true` and a `breeding` record with `status:'bred', daysBred:0, species` is written, but only if the herd is still open (`advanced-reproduction.ts:221-245`). Probe: herd `H-003` (seed 1, draw `0.1829` < `0.6783`) became `bred`; `H-002` (draw `0.9836`) failed, confirming seeded, herd-addressable outcomes.

## What is broken / missing now

1. **Timed AI is not an economic advantage (AR-02, High).** `HEAT_DETECTION.synchronized = 0.95` is below `observed = 1.0` (`livestock-ration.ts:391-395`), so net ovsynch conception `0.68 × 0.95 × 1.05 = 0.678` is *below* plain observed AI `0.68`, while costing `32000` cents vs the `3500`-cent standard AI fee (`livestock-ration.ts:398-402`). Only co_synch (`0.711`) edges plain AI by ~3 points for ~10x the fee. The technician pays a premium for a conception probability that is flat or worse.
2. **The seeded draw ignores protocol choice.** `phase = rngPhaseCoordinate(aiYearIndex, 'night', 'sync_ai', herd.id)` and `uniform(..., protocol.aiDay, phase, 0)` (`advanced-reproduction.ts:208-220`); protocol id is not in the coordinate. Probe math: ovsynch/presynch/co_synch on a given herd at a given `aiDay` all see the same draw, so "timing" is only an efficacy multiplier, not a distinct seeded event.
3. **No sire/semen selection (AR-06).** `semenSku:'standard'` is hardcoded (`:204-207`), so premium semen (`0.75`) cannot be booked through sync; the `breeding` record carries no `sireId`/`epds`.
4. **No re-check of breeding readiness at resolution.** `advanceReproductionNight` only requires the protocol not be completed and the herd still open (`:232-245`); a herd that aged into ineligibility or was bred by another path between booking and AI still resolves the protocol and can be marked `succeeded` without writing `breeding`. Minor accounting inconsistency.
5. **Late-booked protocols resolve on a compressed interval (AR-05).** The clamped `aiDay` (Stage 2) means a day-362 booking resolves day 365, not day 369; the draw is addressed to `aiDay=365`, so the "interval" is cosmetic near year end.

## Exact fixes

- Raise `HEAT_DETECTION.synchronized` above `observed` (e.g. `1.08`) or raise `SYNC_PROTOCOLS` efficacies so timed AI is a genuine, priced conception gain; add an economic assertion test comparing timed-AI expected conception per dollar against plain AI.
- Include `protocolId` in the RNG phase coordinate (e.g. `rngPhaseCoordinate(..., 'sync_ai', `${herd.id}:${protocolId}`)`) so protocol choice produces distinct seeded outcomes; keep a golden replay update.
- Thread `semenSku`/`sireId` from `scheduleSyncProtocol` into `conceptionProbability` and onto the resulting `breeding`/genetics record (AR-06).
- Re-run `isBreedingReady` at resolution and record a `skipped`/`expired` terminal state when the herd is no longer eligible.

## Findings

AR-02, AR-05, AR-06.
