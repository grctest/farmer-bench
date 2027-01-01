# The broiler grower — FarmBench individual-entity audit

Static, source-first audit for `prompts/plan-prompt/animals-02-broiler.md`, re-derived from the current tree on 2026-12-28. Implementation status appended 2026-12-30.

## Verdict

**Implemented and verified (2026-12-30)** — every finding originally raised in this report (F-01–F-12) is now implemented and covered by regression tests, and the end-to-end broiler loop (catalog identity → 300–2,500-head placement → brooder/pen housing → phased starter/grower/finisher ration → 21-day hatchery seam → 63-day grow-out → health, withdrawal and HPAI → state-derived carcass grade → live/processing sale → manure → invariants) is present, reachable and wired to live callers. The realising `live_sale_only` NAV fix (`herdConditionCents === 0` for a growing batch) is in place.

> Original audit record (2026-12-28, preserved): the end-to-end loop was present but several material gaps remained, most importantly an unrealised NAV markup on a growing batch that contradicted the `live_sale_only` contract. All twelve findings were implemented and verified on 2026-12-30.

- **Technical support:** source-verified at symbol/caller level for all 12 stages, with targeted regression tests executed (`bun test tests/unit/entity-readiness/animals-broiler.test.ts tests/unit/entity-readiness/animals-broiler-meat-basis.test.ts` → 39 pass). A fixed-seed dispatcher probe was not run.
- **Economic result:** the source-derived list-price margin is now explicitly computed and checked by `broilerBatchBenchmark` (see F-12) rather than asserted as rentable; batch profitability is **not established** and no per-seed profit claim is made.

## Evidence summary

| Check | Result |
|---|---|
| Prompt anchor symbols resolved | 33 / 33 |
| Prompt anchor files resolved | 26 / 26 |
| `lat.md` references resolved | 17 / 17 |
| Broiler catalog row loaded by `parseAnimalCatalog` | yes (id `broiler`, name `Broiler`) |
| Batch range enforced on buy | 300–2,500 (`BATCH_BELOW_MINIMUM`, `HOUSING_CAP_EXCEEDED`) |
| `live_sale_only` honoured in NAV | **yes** — fixed 2026-12-30 (F-01); original audit result was **no** |
| Runtime probe executed | targeted regression tests executed (`bun test`, 39 pass); fixed-seed dispatcher probe not run |
| Evidence classes used | `source-verified` + targeted runtime regression |

## Findings at a glance

| Id | Severity | Finding |
|---|---|---|
| F-01 | High | Growing broiler herds accrue NAV via `herdConditionCents` before any sale |
| F-02 | Medium | No forward heat-window alert for broilers in `buildObservation` |
| F-03 | Medium | No species-specific heat sensitivity; broilers share cattle 32 °C / 35 °C bands |
| F-04 | Medium | `plans/05-livestock.md` still states 0–14/14–28/28–63 phase boundaries vs engine 21/42 |
| F-05 | Medium | Unweighed day-old broiler live quote falls back to the 2 kg cull default and a 10-month late dock |
| F-06 | Low | `cullPriceCurve` ignores broiler `ready`/`not_ready` cull classes |
| F-07 | Low | `rationSwitchPenalty` costs health only, not gain |
| F-08 | Low | No brooder→pen stage split; housing is one occupancy pool plus `brooderTempC` |
| F-09 | Low | Chore Night caller is `advanceSpeciesChoresNight`, not `advanceHerdDetail` |
| F-10 | Low | Broiler chores are agent-triggered only; no scheduler/worker binding |
| F-11 | Low | Live-head outlet omits the 5% late-sale dock that the processing outlets apply |
| F-12 | Low | Source-derived margin at list prices is near zero/negative; economic viability unproven |

Full detail, exact file/symbol fixes and regression scenarios: [findings-and-fixes.md](findings-and-fixes.md).

**Implementation status (2026-12-30):** all twelve findings (F-01–F-12) are implemented and verified; see [findings-and-fixes.md § Implementation status](findings-and-fixes.md#implementation-status-2026-12-30) and [verification.md](verification.md).

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [stage-01-identity-acquisition.md](stage-01-identity-acquisition.md)
- [stage-02-housing-siting.md](stage-02-housing-siting.md)
- [stage-03-ration-nutrition.md](stage-03-ration-nutrition.md)
- [stage-04-weather-thermal.md](stage-04-weather-thermal.md)
- [stage-05-health-biosecurity.md](stage-05-health-biosecurity.md)
- [stage-06-breeding-lifecycle.md](stage-06-breeding-lifecycle.md)
- [stage-07-daily-chores.md](stage-07-daily-chores.md)
- [stage-08-products-grading.md](stage-08-products-grading.md)
- [stage-09-sell-cull.md](stage-09-sell-cull.md)
- [stage-10-manure.md](stage-10-manure.md)
- [stage-11-death-disposal.md](stage-11-death-disposal.md)
- [stage-12-profit-invariants.md](stage-12-profit-invariants.md)

## Method

- Scope: the single `broiler` animal and the systems a broiler batch depends on. Layers, other livestock, crops, bees, orchard and processing lines were read only where a broiler action calls them.
- Evidence classes: `source-verified` for every claim in this pass. No `runtime-probed` claim is made; prior reports were read only to seed candidate probes, never to establish current status.
- Source anchors were checked for file presence, export status, definition and live callers across `src/`.
- Runtime: `bun test`, the full check chain and live model providers were not run.
