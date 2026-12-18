# Fish pond / aquaculture enterprise - FarmBench entity readiness audit

- Prompt: `prompts/plan-prompt/animals-10-fish-pond.md`
- Entity: the bounded fish-pond enterprise in `src/farmbench/engine/animal-enterprises.ts` (not a catalog livestock species).
- Evidence basis: **source-first**. No runtime probe, no `bun test`, no full check chain and no model provider were run. Nothing in this audit is **runtime-probed**.
- Fixed inputs recorded for any arithmetic: seed `fish-audit-1`, ruleset `realism_v1`, canonical opening (F-001 40-acre leased home place, 10,000,000c cash, no water seam, no labour seam), horizon 365 days.
- This document set supersedes the earlier fish-pond audit in this folder. The older finding ids are kept only where the finding still reproduces from current source.

## Verdict

**Overall: Not functional** (end to end). The build, stock, Night grow-out, care and grading pieces exist and mutate real persisted state, but **no fish can leave a pond through the public tool chain**: the harvest work order cannot be activated by any machine in the shipped catalog. Ordinary refusals on the same loop are also classified as harness errors (see FP-21), which turns a normal guard path into a non-rankable day.

- **Technical support: partial.** Bounded enterprise, real capital, caps, season chain, Night tick, persisted grade and a catalog-authoritative 500c/lb outlet are present. The harvest stage and the refusal taxonomy are broken.
- **Economic viability: not established.** The harvest is unreachable, so no revenue is realisable. Source arithmetic for one 35-40 acre pond shows a thin-to-modest positive operating margin only if survival stays near the ~55% baseline and grade is A/B; at the 40% survival floor the cycle is loss-making. That arithmetic is a counterfactual, not a run.

## Highest-severity findings

| Id | Rank | Summary |
|---|---|---|
| FP-20 | Critical | `create_fish_harvest_work_order` books an order no catalog machine can activate: header crop scope excludes the pseudo-crop `fish` and no fish-capable harvest implement exists. `harvest_fish_pond` therefore never receives an `active` work order through public tools. |
| FP-21 | Critical | Fish handlers return unregistered result codes (`FIELD_NOT_OWNED`, `WORK_ORDER_NOT_ACTIVE`, `POND_LIMIT_REACHED`, `FINGERLING_CAP_EXCEEDED`, `ALREADY_CARED`, ...). The dispatcher converts them to `HARNESS_ERROR`; the provider day then ends `agent_failure`/`harness_error` and the attempt is non-rankable. |
| FP-22 | High | `repairFishPond` charges a flat 400c per condition point while NAV restoration is `pondCapital/100` per point. For a 40-acre pond a full repair costs 40,000c and restores 16,000,000c of NAV (400x). |
| FP-23 | High | `sell_structure` accepts the pond's `POND-*` structure id while the pond record stays in `aquaculture.ponds` and keeps operating, leaving a functional pond with no NAV asset. |

Full list in `findings-and-fixes.md`.

## Stage index (section-3 stages)

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Identity and acquisition | `stage-01-identity-acquisition.md` | Partial |
| 2 | Pond siting and water | `stage-02-pond-siting-water.md` | Partial |
| 3 | Feed and nutrition | `stage-03-feed-nutrition.md` | Partial |
| 4 | Water quality, weather and season chain | `stage-04-water-quality-season.md` | Partial |
| 5 | Health, mortality and biosecurity | `stage-05-health-mortality.md` | Partial |
| 6 | Lifecycle timing (right / early / late) | `stage-06-lifecycle-timing.md` | Not functional |
| 7 | Daily chores | `stage-07-daily-chores.md` | Partial |
| 8 | Harvest execution and grading | `stage-08-harvest-grading.md` | Not functional |
| 9 | Selling, grades, unsellable fish | `stage-09-sell-grades.md` | Functional for reachable lots; no disposal fallback |
| 10 | Byproducts and pond aftermath | `stage-10-byproducts.md` | Partial |
| 11 | Death, disposal and disease failure | `stage-11-death-disposal.md` | Partial |
| 12 | Profit, invariants and repeatability | `stage-12-profit-invariants.md` | Not functional |

## Evidence classes used

- **source-verified** - read directly in current `src/` (or shipped catalog JSON) during this audit.
- **committed-artifact** - `lat.md/` prose, tests, or the previous audit. Useful evidence, never proof that today's source behaves the same.
- **runtime-probed** - none.
- **historical** - superseded claims (for example the old 180c/lb fish price or the claim that grade-C fish is refused).

## Stale premises re-checked (do not re-report as open)

- **FP-01** (no pond drought water behaviour): fixed. `pondWaterSupplyL` curtails supply and writes `waterDeliveredLToday` / `waterShortagePct`; `advanceAquacultureNight` shares finite supply across stocked ponds.
- **FP-06** (grade-C fish refused by the only outlet): **does not reproduce**. `fishLotConsumptionBlock` calls `lotConsumptionBlock` with `requireTraceability:false`; `'C'` is not in `UNSOUND_LOT_GRADES`, fish is not residue-tested and a fish lot carries no hold. `sellFish` prices a C lot at 500c x 0.85 = 425c/lb and `tests/unit/entity-readiness/animals-fish-pond.test.ts` pins that A and C both sell. `lat.md/livestock-systems.md` line 135 still says C is blocked - that prose is stale (reported as FP-36).
- **180c/lb fish price**: no implementation in current source. `fishProvisionalPrice()` resolves the `fish-cents-per-lb` provisional row at 500c/lb.

## Method

1. Read the fish-pond prompt and the non-test `lat.md/` pages named by it (catalog, livestock, land-water, environmental-systems, season-workflows, scheduler, state-seams, persistence-formats, weather, marketing-channels, enterprise-economics, scoring, invariants, tool-catalog, tool-domains, tool-plumbing).
2. Re-derived reality from current source: `animal-enterprises.ts` (whole file), `tools/registry/crop-animal-expansion.ts` (fish entries), `tools/registry.ts` availability, `runner/dispatcher.ts` result-code handling, `runner/tool-validation.ts`, `tools/tool-codes.ts`, `scheduler/*` activation and dispatch, `food-safety.ts`, `market-sale-paths.ts`, `scoring.ts`, `state/invariants*.ts`, `water-rights.ts`, `labor.ts`, `care.ts`, `lender.ts`, `catalog/*`.
3. Walked every stage against the prompt's seven gates and recorded an evidence matrix plus the required trace in each stage document.
