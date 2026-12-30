# The broiler grower — FarmBench individual-entity audit

Static, source-first audit for `prompts/plan-prompt/animals-02-broiler.md`, re-derived from the current tree on 2026-12-28.

## Verdict

**Partially functional** — the end-to-end broiler loop (catalog identity → 300–2,500-head placement → brooder/pen housing → phased starter/grower/finisher ration → 21-day hatchery seam → 63-day grow-out → health, withdrawal and HPAI → state-derived carcass grade → live/processing sale → manure → invariants) is present, reachable and wired to live callers. Several material gaps remain, most importantly an unrealised NAV markup on a growing batch that contradicts the `live_sale_only` contract.

- **Technical support:** `source-verified` at symbol/caller level for all 12 stages; no fixed-seed dispatcher probe was run, so runtime success is not asserted.
- **Economic result:** not probed. Source-derived arithmetic at catalog list prices (see [stage-12](stage-12-profit-invariants.md)) suggests roughly break-even to negative per bird before labour/water, so batch profitability is **not established**.

## Evidence summary

| Check | Result |
|---|---|
| Prompt anchor symbols resolved | 33 / 33 |
| Prompt anchor files resolved | 26 / 26 |
| `lat.md` references resolved | 17 / 17 |
| Broiler catalog row loaded by `parseAnimalCatalog` | yes (id `broiler`, name `Broiler`) |
| Batch range enforced on buy | 300–2,500 (`BATCH_BELOW_MINIMUM`, `HOUSING_CAP_EXCEEDED`) |
| `live_sale_only` honoured in NAV | **no** — growing batch is marked to a live quote (finding F-01) |
| Runtime probe executed | no (not authorized) |
| Evidence classes used | `source-verified` only |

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
