# Fish pond / aquaculture enterprise — FarmBench individual-entity audit

Audit of `prompts/plan-prompt/animals-10-fish-pond.md`, re-derived from the current
tree on 2026-12-28.

## Verdict

**Fully functional for the audited scope — all 18 findings are implemented and
verified by targeted regressions.**

- **Technical support: complete for the audited scope.** The end-to-end loop
  (`build_fish_pond` → `stock_fish_pond` → `advanceAquacultureNight` →
  `create_fish_harvest_work_order` / `activate_work_order` →
  `harvest_fish_pond` → `sell_fish`, plus `manage_fish_pond`
  care/aerate/treat/repair/digest) is wired, persisted, invariant-checked,
  observable and priced in NAV. The scheduler keeps fish-harvest orders active
  (F-01), siting preview and build share the ownership and 30 m water-setback
  gates plus a persisted runoff-contamination model (F-02, F-03), residue is
  observable and digestible once per pond-year (F-04), a stocked pond cannot be
  sold as a structure (F-05), blocked fish lots are skipped and disposable
  (F-06), a named disease episode replaces the heuristic-only alert (F-07),
  pond status publishes per-pond economics and payback (F-08), pond care
  reserves capacity and writes a care ledger (F-09), the `manage_fish_pond`
  schema is closed (F-10), delivered water/shortage are published (F-11), the
  grade-C doc is corrected (F-12), season symbols are re-exported (F-13),
  mature-pond maintenance feed and all write-only seams are wired (F-14), an
  acute oxygen collapse reaches the mass-mortality branch (F-15), pond ids use
  a monotonic sequence (F-16), `CARE_TASK_SPECS.pond` is the single authority
  (F-17), and season-bound tools are availability-gated with required args
  (F-18).
- **Economic viability: marginal and capital-heavy (design constants
  unchanged).** Source arithmetic still shows a positive per-acre operating
  margin only with regular care and a 35-acre minimum pond parcel; the shared
  constants (400,000¢/acre, 500¢/lb) were deliberately not recalibrated.
  `get_fish_pond_status` now publishes the per-pond capital, variable cost,
  expected survival and payback so the economics are visible to an agent.
- **Runtime probe: not performed.** No fixed-seed dispatcher probe was
  authorised; every finding is `source-verified` and now covered by targeted
  unit/tool regressions (see `findings-and-fixes.md#implementation-status` and
  `verification.md`).

### Original audit verdict (2026-12-28, retained as evidence)

**Partially functional (pre-remediation tree).**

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

## Implementation status (post-remediation, 2026-12-30)

All 18 findings are implemented and covered by targeted regressions in
`tests/unit/entity-readiness/animals-fish-pond.test.ts`:

| Id | Status |
|---|---|
| F-01 | Implemented and verified (scheduler keeps fish-harvest orders active; harvest succeeds after a scheduler pass) |
| F-02 | Implemented and verified (ownership gate in `fishPondFieldBuildBlock`) |
| F-03 | Implemented and verified (30 m water setback gate + runoff `contaminationPct` model) |
| F-04 | Implemented and verified (`residueLb` readout + once-per-year `digest` action) |
| F-05 | Implemented and verified (`structureInUse` refuses a stocked pond) |
| F-06 | Implemented and verified (blocked lots skipped; `dispose_unsound_fish_lot`) |
| F-07 | Implemented and verified (named disease episode with treatment window) |
| F-08 | Implemented and verified (`pondEconomics` in `get_fish_pond_status`) |
| F-09 | Implemented and verified (pond care ledger + daily capacity reservation) |
| F-10 | Implemented and verified (closed `manage_fish_pond` schema incl. `points`) |
| F-11 | Implemented and verified (`waterDeliveredLToday` / `waterShortagePct` published) |
| F-12 | Implemented and verified (`lat.md/livestock-systems.md` grade-C wording fixed) |
| F-13 | Implemented and verified (season symbols re-exported from `animal-enterprises.ts`) |
| F-14 | Implemented and verified (post-maturity maintenance feed; `worstNightDeaths`/`sourcePondId` read) |
| F-15 | Implemented and verified (acute oxygen collapse reaches mass-mortality branch) |
| F-16 | Implemented and verified (monotonic pond-id sequence) |
| F-17 | Implemented and verified (`CARE_TASK_SPECS.pond` is the care authority) |
| F-18 | Implemented and verified (season availability predicates + required args) |

See `findings-and-fixes.md#implementation-status` for files, symbols and
evidence, and `verification.md` for the exact commands run.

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
