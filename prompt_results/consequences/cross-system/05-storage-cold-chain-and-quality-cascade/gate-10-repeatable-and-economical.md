# Gate 10 - Repeatable and economical

**Gate verdict: Pass (source-derived), not runtime-probed** - the cascade is deterministic and state-bounded in source, with no unbounded counter or day-relative aging found in the traced paths. A second cycle and a 730-day run are argued from absolute-ordinal arithmetic and explicit clamps, not observed. The economic result is separate and partial (see gate 8 and the README).

## Run identity

Seed `1`, `realism_v1`, observability `full`, detail `herd`, `baseline`, `standard`, pragmatist, 365/730 days. Repeat seeds `2`/`3` and the 730-day run are specified but not executed because runtime is not authorized.

## Repeatability trace

| Property | Evidence | Exact source symbol | Evidence class |
|---|---|---|---|
| No unseeded randomness | No `Math.random` in the storage/cold-chain files read; stochastic paths take a named seed and stream (`forage.spoilage`, `forage.combustion`, `health.treatment`, inspection reveal) | `src/farmbench/engine/forage.ts#advanceForageNight`; `src/farmbench/tools/registry/logistics.ts` (`inspectionDefectReveal`) | source-verified |
| Absolute, not day-relative, aging | Elapsed days use `yearIndex * 365 + day` for lots, forage, eggs, post-harvest and flowers | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`; `src/farmbench/engine/forage.ts#advanceForageNight`; `src/farmbench/engine/postharvest.ts#advancePostharvestNight`; `src/farmbench/engine/species-husbandry.ts#advanceSpeciesChoresNight` | source-verified |
| Bounded accumulators | Mycotoxin 0-100; storage loss <= 0.95; prep multiplier 0.45-1.0; honey loss <= 60 and days <= 365; pest population <= 100; produce loss <= 0.85; pumpkin chilling <= 30%; post-harvest day keys pruned to 3; co-storage mates <= 16 | `src/farmbench/engine/drying.ts#mycotoxinRiskIndex`; `src/farmbench/engine/storage-logistics.ts#MAX_STORAGE_PEST_POPULATION`; `src/farmbench/engine/postharvest.ts#pruneProcessedDays` | source-verified |
| Monotone guards | `gradedSpoiled`; `lastFlowerDecayOrdinal`; `storageLossPct` monotone; grade steps only down in the egg/forage/fish paths | `src/farmbench/engine/postharvest.ts#advancePostharvestNight`; `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` | source-verified |
| Once keys | Dryer fee/fuel, contaminated egg disposal, refused disposal, post-harvest disposal, co-storage isolation, elevator ticket | `src/farmbench/engine/drying.ts` batch keys; `src/farmbench/engine/food-safety.ts#disposeContaminatedEggs`; `src/farmbench/engine/elevator.ts#elevatorSettlementTicketId` | source-verified |
| Second cycle terminates | `advanceStoredCropQuality` filters zero-quantity lots; forage lots become `depleted`; post-harvest lots are removed on disposal; pest population caps; honey days cap | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`; `src/farmbench/engine/forage.ts#advanceForageNight` | source-verified |
| 730-day state growth | No cumulative unbounded counter was found in the storage cascade. Notices are the main accumulated list: market lifecycle notices are capped at `MARKET_NOTICE_DAILY_LIMIT` (24/day) by `appendBoundedMarketNotices`, while `SILO_HEATING`/`WET_HOLDING_LIMIT` notices are deduped per lot/day by stable ids but have no global cap, so inbox size grows with lots x days (memory, not a harness fault) | `src/farmbench/engine/market-rhythm.ts#appendBoundedMarketNotices`; `src/farmbench/engine/market-system.ts#createMarketSystem` | source-verified |

## Economical trace

| Product | Cost that is real | Cost that is weak or bypassable | Evidence class |
|---|---|---|---|
| Grain | Drying fee + fuel, aeration 120 c/h, prep 2,500 c, bait 4,000 c, isolation 500 c, disposal | Pest contamination can leave through a non-haul outlet without the 4,000 c bait (F-05-03) | source-verified |
| Milk | 4,500 c cooler service, 900 c emergency cool, mastitis course + withdrawal, disposal 2,500 c | None found; alternate outlets cannot beat the processor ceiling | source-verified |
| Eggs | Disposal 2,500 c | Grade B/C is a discount, not a loss of the lot; the warm branch is dead (F-05-04) | source-verified |
| Forage | Storage cost per kg, disposal duty once per lot/year, combustion loss | A combustion-risk bale can be consumed as feed instead of paying disposal (F-05-06) | source-verified |
| Produce / root | Post-harvest labour + energy, clamp protection 1,200 c, disposal 2,500 c | `hold_produce` is free and can lower the Night loss by declaration (F-05-05) | source-verified |
| Flowers | Cooler energy + handling every Night, processing labour/energy | The `hold_flowers` call itself is free, but the cooler is the real asset and operating cost | source-verified |
| Honey | Carryover storage cost, disposal, resample | Clearance cannot be self-certified | source-verified |
| Fish | 500 c per care visit, one per pond-day | Care is capped at +10 health/visit | source-verified |
| Cross-outlet | Disposal fee scales 2,500 c to 50,000 c | Donation can accept a lot the elevator would sample (F-05-10) | source-verified |

## Explicit non-re-probe statement

No run, test, lint, typecheck, `lat check`, full check or provider was executed. There is no runtime-probed claim in this report. Gate 10's "Pass" means "no source-level non-termination or nondeterminism was found", not "a 730-day run was observed to terminate". The 730-day assertion must be re-established by an authorized probe before it can be treated as runtime evidence.

## Positive and negative repeatability regressions

| Id | Scenario | Required outcome |
|---|---|---|
| P1 | Run the same seed and identical tool sequence twice | Identical terminal state hash and identical ledger posting memos |
| N1 | Change the seed | Different seeded outcomes only where a seeded stream is used; determinism per seed unchanged |
| P2 | Leave a wet bin for 730 days | Bounded losses, lot quantity 0 or positive, no throw, no unbounded array growth |
| N2 | Clean, dry, baited bin for 730 days | No wet-bin loss; prep stamp expires after 180 days and must be renewed |
| P3 | Second honey season after day 365 | Storage fields valid, days in range, no throw (the reset itself is F-05-08) |

## Complete tuple index

| Tuple field | Recorded |
|---|---|
| Public tool/action and schema | `gate-01-triggerable-and-reachable.md` |
| Registration and availability predicate | `gate-01-triggerable-and-reachable.md` |
| Handler | `gate-01-triggerable-and-reachable.md` |
| Engine mutation | `gate-02-immediate-and-stateful.md` |
| Scheduler/Night caller | `gate-03-progressive-and-bounded.md` |
| Persisted state | `gate-05-persistent.md` |
| Observation/alert | `gate-06-observable-and-actionable.md` |
| Recovery action | `gate-07-recoverable-at-real-cost.md` |
| Buyer/disposal gate | `gate-08-valued-and-refused-correctly.md` |
| Ledger/NAV settlement | `gate-09-settled-and-durable.md` |
| Exact source symbol | Every table row in gates 1-10 |
| Evidence class | Every table row in gates 1-10 |
