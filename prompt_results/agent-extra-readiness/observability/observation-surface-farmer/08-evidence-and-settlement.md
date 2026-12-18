# Stage 8 — Evidence and settlement

**Question:** does a fixed-seed 365-day year produce observable evidence that
every actionable slice appears, or is the mechanic cosmetic?

**Verdict:** the observation is real, live and exercised every round, but the
repository's committed season evidence does not prove slice coverage
(OBS-19). No `--seed 1` probe was run in this audit (operator constraint: no
tests, benchmarks or season simulations; static evidence only).

## What the evidence chain looks like

| Evidence | Where | What it proves |
| --- | --- | --- |
| Tool exposure | `src/farmbench/tools/registry/observe.ts#observeToolEntries`, `registry.ts#availableToolsForState` | `get_observation` is admitted in every phase/state |
| Dispatch | `src/farmbench/runner/dispatcher.ts#invokeTool`, `#invokeToolCore` | The call runs through the guarded transactional path |
| Agent loop | `src/farmbench/providers/session.ts#runProviderDay` → `prompt.ts#buildDayPrompt` → `cachedObservation` | The observation is rebuilt every round of every day |
| Scripted tool use | `src/farmbench/season/human-baseline.ts#CURRICULUM_SCENARIOS` ("read-the-farm" calls `get_observation`) | The tool is callable from a scripted session |
| Worker scope | `src/farmbench/runner/delegation.ts#workerObservation` | Delegated workers get a scoped observation |
| Dashboard | `src/_elysia/app/src/routes/runs.ts` (`buildObservation(frame.state)`) | Replay frames can render the observation |
| Performance | `src/farmbench/validity/performance.ts#PERFORMANCE_BUDGETS` (25 ms observation budget) | `buildObservation` is measured, not just declared |
| Season artifact | `docs/reference/scripted-year-baseline.json` (described in `lat.md/validity-evidence.md#Baselines`) | Opening/terminal NAV, profit, harvested-lot counts and hashes for three fixed seeds |

## OBS-19 (Medium) — no committed evidence that every actionable slice appears

**Evidence**

- `lat.md/validity-evidence.md#Baselines` says the reference artifact records
  opening/terminal NAVs, profit cents, harvested-lot counts and hashes for
  three fixed seeds. It carries no observation slices.
- `src/farmbench/runner/scripted.ts#runScriptedFarmYears` (the driver that
  produces the reference year) never calls `get_observation`; a grep over
  `src/farmbench/runner`, `src/farmbench/cli`, `src/farmbench/season` and
  `scripts` finds `get_observation` only in the human-baseline curriculum,
  the delegation worker path and the dashboard/replay paths.
- The only per-slice assertions mentioned in the docs are test-level
  (`lat.md/tools.md#Observations` mentions a walk-the-observation test), and
  tests are outside this audit's reading scope.

**Agent impact:** nothing in a published artifact lets a reviewer confirm that
a seeded 365-day run actually emits readiness, pending inputs, cash flow and
domain slices rather than silently pruning them (which OBS-01 shows can
happen). The mechanic is real in code, but its coverage is unproven.

**Fix:** commit a seed-1 observation snapshot (redacted) under
`docs/reference/` or assert a per-top-level-field presence/absence policy in a
golden test, including the known-conditional slices. A cheap first version:
build the opening observation and assert that `readiness.herdCare` has H-001
with non-empty `due`, that `cashFlow` has zero payables, that `pendingInputs`
is empty, and that `domains` is exactly the four opening domains.

## Conditional-slice reachability (static)

Each conditional top-level slice has a named activation path, so no slice is
unreachable by construction:

| Slice | Activation | Creating path (examples) |
| --- | --- | --- |
| `sales` | any saleable lot/position/contract | opening inventory already has four lots |
| `welfareCertification` | certification application | `apply_certification` |
| `grassFedCertification` | certification + pasture herds | `apply_certification`, `assign_pasture` |
| `parlourCrew` | dairy herd | `buy_livestock` dairy |
| `flowerEnterprise` | flower budget non-zero | flower planting/cuts |
| `carryover` | paused/overdue work order | scheduler pauses, overdue orders |
| `manureReadiness` | MMP, storage or application record | `file_report report_type=mmp`, manure storage build, `apply_manure` |
| `lender` | pledge, covenant breach or default | `pledge_collateral`, breach/default |
| `farmPlan` | filed plan | `record_farm_plan` |
| `lineage` | value-added batch or graded post-harvest lot | `process_value_added_batch`, grading line |
| `rounds` | prompt options | provider loop only |
| `tmrMixing` | TMR ration lot | `mix_tmr` |
| `apiary` | colonies | `manage_bees` establish |
| `ponds` | aquaculture seam | `build_fish_pond` |
| `coop` | co-op seam | `join_coop` |
| `info` | information seam | `subscribe`, `buy_sensor` |
| `marketReport` | market rhythm | `createSession` stamps it; `manage_markets enable` |
| `diversified` | diversified seam | `offer_agritourism`, `convert_field_to_energy`, `build_digester` |
| `valueAdded` | value-added seam | `build_processing_line`, batch |
| `protected` | greenhouse | `build_protected_structure` |
| `postharvest` | post-harvest line | `build_postharvest_line` |
| `transplants` | nursery batches | `raise_transplants` |
| `poultryNextActions` | registered poultry cycle | `manage_poultry action=register` |
| `reviewBacklog` | critical unreviewed delegated task | `assign_task`/delegation |
| `emergencyLoan` (inside `finance`) | distress | overdraft/credit distress |
| `observability` | provider boundary | `applyObservability` |

## Settlement relationship

The observation is a read projection over already-settled state, not a
settlement input:

- `lat.md/architecture.md#Module layers` says the engine's import denylist
  includes `observe`, so a state transition cannot import the observation
  layer; the dependency points from `observe.ts` into state.
- `Observation.settlementBasis` exists precisely to separate persisted
  settlement inputs from advisory projections, and `buildObservation`
  asserts the id sets are disjoint.
- Therefore a defective observation cannot corrupt cash, inventory or grade
  directly. Its damage is decision-side: an agent that never sees a due chore,
  a saleable lot or a payable wall chooses worse actions, and those actions
  settle normally.

## What a future seed-1 probe should do (not run here)

When compute is available:

1. `farmbench run --driver noop_loop --seed 1` for exposure, or a scripted
   session that calls `get_observation` at each phase and records
   `canonicalHash(observation)` per phase.
2. Assert per-top-level-field presence/absence against the policy table, and
   assert `storage`/`sales` dropped-row counters once OBS-01/OBS-11 are fixed.
3. Re-run the same seed and compare hashes to prove the observation is
   deterministic.

## Verdict by stage

| Stage | Verdict |
| --- | --- |
| 1 Tool exposure | Works; provider schema gap (OBS-07) |
| 2 Slice inventory | Broad, but incomplete/truncated slices (OBS-01…05, 11…13) |
| 3 Readiness | Reaches observation; herd care lossy, crew availability missing |
| 4 Pending inputs / cash flow | Present; unactionable (OBS-03, OBS-04) |
| 5 Domain slices | Every active domain has a slice; domain list partial (OBS-14) |
| 6 Enabling tools | Strong in alerts/notices/opportunities; gaps elsewhere |
| 7 Caching | Identity-safe; option key and delta incomplete (OBS-06, OBS-08) |
| 8 Evidence and settlement | Mechanic live; no committed slice-coverage evidence (OBS-19) |
