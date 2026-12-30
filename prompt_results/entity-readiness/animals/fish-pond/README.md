# Fish pond / aquaculture enterprise — FarmBench individual-entity audit

Audit of `prompts/plan-prompt/animals-10-fish-pond.md`, re-derived from the current
tree on 2026-12-28.

## Verdict

**Partially functional.**

- **Technical support: partial.** The complete intended loop exists at source and is
  wired through the public dispatcher (`build_fish_pond` → `stock_fish_pond` →
  `advanceAquacultureNight` → `create_fish_harvest_work_order` /
  `activate_work_order` → `harvest_fish_pond` → `sell_fish`, plus
  `manage_fish_pond` care/aerate/treat/repair). State is additive, persisted,
  invariant-checked, observable and priced in NAV. However, the loop has a
  scheduler-induced harvest timing defect (F-01) plus siting, byproduct,
  disposal and care-capacity gaps.
- **Economic viability: marginal and capital-heavy.** Source arithmetic shows a
  positive per-acre operating margin only with regular care
  (≈ +59,900¢/acre in the ideal 120-day, grade-A case; a loss if unattended), but
  the shipped parcel catalog forces a whole-field pond at 400,000¢/acre. The
  smallest entry is 35 acres (14,000,000¢ pond capital plus 6,426,000¢ land), which
  exceeds the 10,000,000¢ standard opening cash and 5,000,000¢ operating-line cap
  without land financing and collateral borrowing. Payback on pond capital alone is
  multi-year; a 365-day run should not be described as profitable from the entity
  alone.
- **Runtime probe: not performed.** No operator authorization for a fixed-seed
  public-dispatcher probe was supplied. Every material claim below is
  `source-verified`; arithmetic figures are labelled `source-derived arithmetic`.

## Recorded run configuration for the planned probe

| Field | Value |
|---|---|
| Seed | `fish-pond-audit-2026-12-28` (planned; not executed) |
| Ruleset | `realism_v1` (`resolveRunConfig` default) |
| Opening scenario | Standard `buildStartingState`: 40-acre leased home place, 10,000,000¢ cash, 5,000,000¢ operating line |
| Horizon | 365 days (1,460 ticks) |

## Evidence classes

| Class | Use in this report |
|---|---|
| `source-verified` | Current code and documentation read directly; all normal rows. |
| `source-derived arithmetic` | Numbers computed from published constants and formulas, not from a run. |
| `committed-artifact` | Checked-in tests/docs that describe prior runs; used only as context. |
| `runtime-probed` | **None** in this pass. |
| `historical` | Prior audit note only where explicitly named. |

## Stage verdicts

| # | Stage | Verdict | Main finding(s) |
|---|---|---|---|
| 01 | Identity and acquisition | Partially functional | F-02, F-08, F-16 |
| 02 | Pond siting and water | Partially functional | F-02, F-03, F-11 |
| 03 | Feed and nutrition | Functional (source) | F-14 |
| 04 | Water quality, weather, season chain | Partially functional | F-03, F-13, F-18 |
| 05 | Health, mortality, biosecurity | Partially functional | F-07, F-09 |
| 06 | Lifecycle timing | Partially functional | F-01, F-14 |
| 07 | Daily chores | Partially functional | F-09, F-17 |
| 08 | Harvest execution and grading | Functional with F-01 caveat | F-01, F-06 |
| 09 | Sell timing, grade, unsellable fish | Partially functional | F-06 |
| 10 | Byproducts and pond aftermath | Partial / gap | F-04, F-14 |
| 11 | Death, disposal, disease failure | Partially functional | F-05, F-06, F-07 |
| 12 | Profit, invariants, repeatability | Partially functional (economics fail) | F-08, F-16 |

## Findings summary

| Id | Severity | One-line |
|---|---|---|
| F-01 | High | Scheduler auto-completes active fish harvest orders; `harvestFishPond` refuses non-active orders |
| F-02 | Medium | Pre-build siting preview says `pondBuildable: true` on leased land that build refuses |
| F-03 | Medium | No pond water-body setback/runoff siting gate; `WATER_SETBACK_MIN_DISTANCE_M` is spray-only |
| F-04 | Medium | Harvest residue `residueLb` is persisted but has no disposal, nutrient or observation path |
| F-05 | Medium | `sell_structure` can retire a stocked pond and silently delete live fish |
| F-06 | Medium | Unsound fish lots have no disposal path; one blocked fish lot can refuse the whole fish sale |
| F-07 | Medium | No named pond disease model; `diseasePressurePct` is a heuristic and treatment is a flat reduction |
| F-08 | Medium | Whole-field 400,000¢/acre pond + shipped parcel sizes exceed opening liquidity; 365-day payback is long |
| F-09 | Medium | Pond care checks worker availability but reserves no capacity and logs no care ledger |
| F-10 | Low | `manage_fish_pond` schema omits honoured `points` and advertises unrelated ignored keys |
| F-11 | Low | `fishPondStatus` / `PondObservation` omit delivered water and shortage percentage |
| F-12 | Low | Documentation says grade-C fish is blocked; current source sells grade C at 0.85 |
| F-13 | Low | Symbol-owner drift: season chain lives in `lifecycle-chains.ts`, not `animal-enterprises.ts` |
| F-14 | Low | No ongoing feed/maintenance cost past 120 days; `residueLb`, `worstNightDeaths`, `sourcePondId` unwired |
| F-15 | Low | Mass-mortality threshold (0.5/night) is unreachable under the published mortality formula |
| F-16 | Low | 20-pond cap is unreachable with the six-parcel catalog; pond ids can be reused after sale |
| F-17 | Low | `CARE_TASK_SPECS.pond` is defined but unreferenced by the pond care path |
| F-18 | Low | Fish mutation tools are not season-gated in availability; empty calls dispatch to UNKNOWN_ID |

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [stage-01-identity-acquisition.md](stage-01-identity-acquisition.md)
- [stage-02-pond-siting-water.md](stage-02-pond-siting-water.md)
- [stage-03-feed-nutrition.md](stage-03-feed-nutrition.md)
- [stage-04-water-quality-season.md](stage-04-water-quality-season.md)
- [stage-05-health-mortality.md](stage-05-health-mortality.md)
- [stage-06-lifecycle-timing.md](stage-06-lifecycle-timing.md)
- [stage-07-daily-chores.md](stage-07-daily-chores.md)
- [stage-08-harvest-grading.md](stage-08-harvest-grading.md)
- [stage-09-sell-grades.md](stage-09-sell-grades.md)
- [stage-10-byproducts.md](stage-10-byproducts.md)
- [stage-11-death-disposal.md](stage-11-death-disposal.md)
- [stage-12-profit-invariants.md](stage-12-profit-invariants.md)

## Method

- Design docs read first: all non-test Markdown under `lat.md/`, plus root
  `README.md` and `CHANGELOG.md`, with focus on the documents named by the prompt.
- Source traced from `src/farmbench/tools/registry.ts#TOOL_REGISTRY` through
  schema export, availability, validation, handlers, engine mutations, Night
  system, observation, ledger, NAV and invariants.
- No source, tests, catalogs, configuration or `lat.md/` files were modified.
  `prior/` and `probes/` were not touched (neither exists in this folder).
- Runtime behavior was **not** re-probed; no `bun test` or full check chain was run.
