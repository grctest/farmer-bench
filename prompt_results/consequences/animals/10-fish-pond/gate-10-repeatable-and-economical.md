# Gate 10 — Repeatable and economical

A second cycle reaches terminal state without harness faults; guard paths fail safely and support cost is separate from economics.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | After harvest, the same pond can be stocked again in season; `build_fish_pond` can build up to `MAX_FISH_PONDS (20)` distinct ponds. | `src/farmbench/engine/animal-enterprises.ts#harvestFishPond`, `#stockFishPond`, `#MAX_FISH_PONDS` |
| Registration/availability predicate | `stockFishPond` refuses `ALREADY_STOCKED`, `OUT_OF_SEASON`, `INVALID_QUANTITY`, `FINGERLING_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`; `buildFishPond` refuses owned/occupancy/capacity failures safely. | `src/farmbench/engine/animal-enterprises.ts#stockFishPond` lines 711-741, `#buildFishPond` lines 622-655 |
| Handler | All fish handlers return `ok:false` with a code and optional `enablingTool` rather than throwing; registry maps these to rejection codes. | `src/farmbench/engine/animal-enterprises.ts#AnimalEnterpriseResult`; `src/farmbench/tools/registry/crop-animal-expansion.ts` lines 441-448 |
| Engine mutation | Harvest clears per-cycle fields; `residueLb` remains; a second stocking resets `growthDays: 0`, `healthPct: 100`, `survivalPct: 100`, `ration: 'plan'`, and charges stocking cost again. | `src/farmbench/engine/animal-enterprises.ts#harvestFishPond` lines 878-912, `#stockFishPond` lines 746-758 |
| Scheduler/Night caller | Aquaculture remains an unconditional tick system in every standard run, including pond-free runs, where it returns state unchanged (additive guarantee). | `src/farmbench/engine/systems.ts#standardSystemNames`, `#createStandardSystems`; `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight` lines 466-471 |
| Persisted state | Each cycle produces a distinct lot id `FISH-<pondId>-<yearIndex>-<day>` via `uniqueNoticeId`; the pond structure and residue persist across cycles. | `src/farmbench/engine/animal-enterprises.ts#harvestFishPond` lines 848-851; `src/farmbench/core/ids.ts#uniqueNoticeId` |
| Observation/alert | A second cycle reuses the same notices/alerts; no stale harvest-ready alert remains after harvest because `harvestReady` derives from `growthDays`. | `src/farmbench/engine/animal-enterprises.ts#fishPondStatus`; `src/farmbench/engine/observe-alerts.ts` lines 1410-1420 |
| Recovery action | Repeatable paid care is available each cycle; overstocking and out-of-season attempts fail safely with enabling tools. | `src/farmbench/engine/animal-enterprises.ts#careForFishPond`, `#stockFishPond` |
| Buyer/disposal gate | Each cycle's lot is valued by the same `fishProvisionalPrice()`/`FISH_GRADE_MULTIPLIER` path; no outlet accepts a relabeled fish lot. | `src/farmbench/engine/animal-enterprises.ts#sellFish`, `#fishProvisionalPrice` |
| Ledger/NAV settlement | Repeated cycles append separate ledger entries; `computeNav` re-sums current inventory/structures, so no double-count of a harvested lot after removal. | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav` |

Technical support is repeatable and fail-safe for implemented seams. Economic viability is a separate, source-derived result:

- P1 illustration (1 acre, 500 fingerlings at cap, `ration:'plan'`, care every ≤3 nights): stocking `500*(200+100)=150000c`; about 120 nights at `0.005` baseline mortality leaves ~274 survivors (~411 lb at 1.5 lb/fingerling); A-grade value `round(411*500*1.1)=226050c`; care ~40 calls * 500c = 20000c; disposal ~226*5 = 1130c. Operating margin ~54920c, with the 400000c pond capital retained as a structure asset.
- Neglected illustration (no care, `ration:'under'`): health falls to the 30 floor, growth stalls below the 50 gate, survival floors at 40 (~200 fish), grade C, immature downgrade; a ~75 lb C lot values `round(75*500*0.85)=31875c` against 150000c stocking — a large loss with no silent reset.

Figures are source-derived arithmetic on published constants, not measured runtime outcomes. The catalog price is provisional (`confidence: 'low'`, `retrievedAtIso: null`), so economic certainty is limited.

- **MISSING — a pond replacement/rebuild cycle after structural failure; no pond structure ever degrades.**

Verdict: Partially functional
Evidence class: source-verified
