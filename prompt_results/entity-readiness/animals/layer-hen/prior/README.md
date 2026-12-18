# Layer hen (Laying hen) entity-readiness audit - index

Prompt executed: `prompts/plan-prompt/animals-01-layer-hen.md` (read in full before work).
Entity: catalog animal `layer`, display name **Laying hen**.
Audit date: 2026-12-17.

## Overall verdict

**Partially functional.**

- Technical-support result: **partially supported** - the buy -> house -> feed ->
  collect -> sell -> cull -> manure -> mortality loop is implemented, registered
  and reachable from source; the lifecycle layer (molt persistency, productive
  horizon), species-cap enforcement, HPAI control-zone durability and hatchery
  value accounting are defective or advertised-only.
- Economic result: **not established** - no fixed-seed 365-day run was executed,
  so no profitability claim is made. Source arithmetic at catalog prices is
  positive for a fed flock, but the committed reference year
  (`docs/reference/scripted-year-baseline.json`) is unprofitable on seeds 1-3 for
  the whole-farm scripted driver, so neither the reference nor one seed proves
  flock economics.

No `bun test`, check chain or live model provider was run. No runtime probe was
authorized, so every runtime behavior below is **not re-probed**.

## Probe basis (recorded, not executed)

| Item | Value |
| --- | --- |
| Fixed seed | `1` (reference seed set is `1,2,3`; seed 1 recorded as the audit anchor) |
| Ruleset | `realism_v1` (the only ruleset; `resolveRunConfig`) |
| Opening scenario | Default `buildStartingState` opening: day 1 morning, 365-day calendar, 10,000,000 cents cash, layer herd `H-001` (60 head, `daysSinceBirth` 126, value 48,000 cents), 2,000 kg layer-ration, 1,000 kg straw bedding, 2,000 sq ft barn |
| Horizon | 365 days = 1,460 ticks (4 phases/day) |
| Probe status | Not run. Seed/ruleset/scenario/horizon are the basis for reasoning only. |

## Evidence classes

- **source-verified** - read directly from current code/data in this repo.
- **committed-artifact** - a checked-in artifact (docs/reference, CHANGELOG).
- **runtime-probed** - none in this audit (not authorized).
- **historical** - a prior report/CHANGELOG statement, never used to establish current status.

## Deliverables

| File | Section-3 stage |
| --- | --- |
| [stage-01-identity-acquisition.md](stage-01-identity-acquisition.md) | 1. Identity, catalog and acquisition |
| [stage-02-housing-siting.md](stage-02-housing-siting.md) | 2. Housing and siting: best and worst |
| [stage-03-ration-nutrition.md](stage-03-ration-nutrition.md) | 3. Ration and nutrition: good and bad |
| [stage-04-weather-thermal.md](stage-04-weather-thermal.md) | 4. Weather and thermal conditions |
| [stage-05-health-biosecurity.md](stage-05-health-biosecurity.md) | 5. Health and biosecurity: best and worst |
| [stage-06-breeding-lifecycle.md](stage-06-breeding-lifecycle.md) | 6. Breeding and lifecycle timing |
| [stage-07-daily-chores.md](stage-07-daily-chores.md) | 7. Daily management chores |
| [stage-08-products-grading.md](stage-08-products-grading.md) | 8. Products and quality grading |
| [stage-09-sell-cull.md](stage-09-sell-cull.md) | 9. When to sell or cull, price by quality |
| [stage-10-manure.md](stage-10-manure.md) | 10. Byproducts and manure |
| [stage-11-death-disposal.md](stage-11-death-disposal.md) | 11. Death, disposal and disease failure |
| [stage-12-profit-invariants.md](stage-12-profit-invariants.md) | 12. Profit, invariants and repeatability |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings with fixes and regression scenarios |
| [verification.md](verification.md) | Method, evidence ledger, fixed-seed/horizon record, limits |

## Finding counts

| Severity | Count |
| --- | --- |
| Critical | 1 |
| High | 3 |
| Medium | 10 |
| Low | 3 |

Ids: LH-01 ... LH-17; see [findings-and-fixes.md](findings-and-fixes.md).
