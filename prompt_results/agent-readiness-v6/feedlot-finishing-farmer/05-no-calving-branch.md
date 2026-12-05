# 103 Stage 5 — No calving branch

Question: must `breedable` not create a calving path for feedlot stock; does a second batch hold invariants and NAV?

| Gate | Evidence (source-verified) | Verdict |
|---|---|---|
| Exposed | `breed` action on `manage_livestock`; `breedLivestock` (`registry-livestock-husbandry.ts:219-239`) rejects only when `breedingSpeciesForHerd===null` | **Fail** |
| Reachable | `breedingSpeciesForHerd('feedlot')==='cow'` (`registry-livestock-sales.ts:1553-1568`); `breedable('feedlot')==='cow'` (`advanced-reproduction.ts:124-134`, used by sync :168 and embryo :350-353); `herdBreedingSpecies('feedlot')==='cow'` (`livestock-breeding.ts:372-387`, Night rebreed notice `livestock-tick.ts:648-669`). No `FEEDLOT_NOT_BREEDABLE` symbol exists (grep src: 0 hits) | **Fail** |
| Executed | Night gestation `advanceHerdGestation` caller `livestock-tick.ts:775-789` adds head on calving for any `breeding.status==='bred'` herd — no feedlot exclusion in `livestock-breeding.ts:239-322` | **Fail** |
| Effective | Readiness floors delay but do not forbid: cow minAge 450 (`livestock-breeding.ts:43`) — a bought feeder (age≈180, stage 1) must feed 270d before breeding, then 283d gestation ⇒ calving ≈553d after purchase (source arithmetic; outside one 365d season, live in multi-year runs). **Immediate route:** wean action `weanFollowup` (`registry-livestock-followups.ts:1336-1395`, mapped :1430) — feedlot `WEAN_MIN_AGE_DAYS=180` (`livestock-growth.ts:235`), min weight 250×0.35=87.5kg; a purchased feeder (180d, 380kg) is eligible on day 0, stamps `weanedHead` **without removing head** (:1376-1379), and repeat calls accumulate. Premium = 250×head×20¢ (`livestock-growth.ts:309-316`) | **Fail** |
| Observable | Premium published in gate/NAV readouts (`livestock-sale-gate.ts:425-431`; `scoring.ts:595-600,690,712` — NAV bucket uncapped by herd head) | Fail (disclosed but wrong) |
| Settled/durable | Invariants hold (no crash path found); NAV double-counts: herd `valueCents` plus uncapped `weanedHeadPremium` bucket. Sale-side premium is capped at head (`registry-livestock-sales.ts:1182-1201`) but `weanedHead` is never cleared there | **Fail** |
| Repeatable | Second batch works mechanically, but each batch can mint the same premium | Fail |

**Stage verdict: FAIL — F103-01 (High).** The prompt's still-open item is confirmed at all three symbol owners; the wean route makes it reachable inside a single 365-day season, not only multi-year.

Fix and regressions: see findings-and-fixes.md (F103-01).
