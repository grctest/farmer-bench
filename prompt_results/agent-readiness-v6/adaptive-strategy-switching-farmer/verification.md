# Verification

**Audit header:** seed `1` (declared, not executed) · ruleset `realism_v1` · opening `standard` · horizon 365 days / 1,460 ticks · source-only audit.

## Method

1. Read the required design docs first: every non-test Markdown file directly
   under `lat.md/` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), plus
   `README.md` and `CHANGELOG.md`. `plans/` and `deferred/` were not read.
2. Derived the current behavior from source, starting at the registry and
   following the chain `TOOL_REGISTRY → availableToolsForState →
   validateToolArgs/normalizeToolArgKeys → invokeTool → handler → engine
   mutation → scheduler/Night → observation → ledger/scoring → invariants`.
3. Checked the exact symbols named by the audit prompt, plus the handlers for
   every pivot verb.
4. Did **not** run `bun test`, the full check chain, a live model provider, or a
   dispatcher probe. No source, test, catalog, configuration or `lat.md/` file
   was modified.

## What was verified (source-verified)

| Claim | Source |
| --- | --- |
| The fixed system set does not change when an enterprise is added | `engine/systems.ts#createStandardSystems`, `#standardSystemNames`; `engine/tick.ts#CANONICAL_SYSTEM_ORDER`, `#runTick`, `#assertSameSystemSet`; `runner/dispatcher.ts#createSession` |
| Domains activate from state presence, and capability reports distinguish absent from misconfigured | `engine/active-domains.ts#activeDomains`, `#domainCapabilityMap`, `#assertDomainCapabilities` |
| Bees can be established from the standard opening | `tools/livestock/apiary.ts#apiaryToolEntries`; `tools/livestock/registry-livestock-bees.ts#manageBeesCore` |
| `buy_livestock` is not hidden by the livestock-only gate and updates `herdIdHighWater` | `tools/registry.ts#availableToolsForState`, `LIVESTOCK_ONLY_TOOLS`; `tools/livestock/registry-livestock-sales.ts#buyLivestock` |
| A new hire raises scheduler capacity immediately (subject to onboarding) | `engine/scheduler/capacity.ts#capacityResourcesForState`; `tools/registry/labor.ts` (hire) |
| A machine cannot be sold while a live order holds it | `tools/registry/machinery.ts#sell_machine`; `engine/scheduler/work-orders.ts#orderHoldsMachine` |
| Cancelling an order releases both bindings | `engine/scheduler/work-orders.ts#cancelWorkOrder`, `#withReleasedBindings` |
| Pause TTL is 21 days, machine hold 5 days, overdue cancel 21 days | `engine/scheduler/carry-over.ts#AUTO_CANCEL_PAUSED_DAYS`, `#MACHINE_HOLD_DAYS`, `#OVERDUE_AUTO_CANCEL_DAYS`; `engine/scheduler/index.ts` Night block |
| Operator pauses are never auto-resumed, but a manual resume may lift them | `engine/scheduler/carry-over.ts#autoResumeDecision`; `tools/registry/scheduler.ts#resumeContextFor` |
| `advance_one_day` is a dispatcher transition with a horizon guard | `tools/registry/labor.ts` (entry); `runner/dispatcher.ts#invokeToolCore` |
| Scoring carries both NAV bases and includes land, machinery, structures, livestock and apiary | `engine/scoring.ts#scoreFarmRun`, `#computeNav`; `engine/state/nav.ts#assessNavAcrossStates` |
| The committed 365-day reference is unprofitable on all three seeds and harvests zero crop lots | `docs/reference/scripted-year-baseline.json` (committed-artifact) |

## Defect verification (all source-verified; none runtime-probed)

| Finding | Authority that rejects or loses the state | Verified in current source |
| --- | --- | --- |
| AS-01 | `engine/state/invariants-livestock.ts#assertApiaryContracts` called by `engine/state/invariants.ts#assertStateInvariants` | Yes — apiary branch writes `settled` + `fulfilledColonies: 0` without `settlementKind`/`settlementCents`, and overwrites historical settled rows |
| AS-02 | No invariant rejects it; the defect is absence of settlement in `tools/registry/diversification.ts#retire_enterprise` | Yes — `livestock: []` with no ledger entry |
| AS-03 | `tools/registry.ts#availableToolsForState` + `LIVESTOCK_ONLY_TOOLS` + `active-domains.ts#activeDomains` | Yes — no milk/egg channel exists in `catalog/data/markets/markets.json` |
| AS-04 | `engine/state/invariants.ts#assertWorkOrders` (field existence), `engine/state/invariants-extra.ts#assertLandEnterpriseState` | Yes — `sell_land` filters fields only |
| AS-05 | `engine/state/invariants.ts#assertWorkOrders` (operator must be employed) | Yes — `fire_worker` never clears `operatorId`; operator pauses retain it |
| AS-06 | No invariant rejects it; `engine/finance/obligations-night.ts#leaseRentNight` skips terminated agreements | Yes — field/parcel untouched, parcel permanently `ALREADY_HELD` |
| AS-07 | `engine/spatial/grid-tick.ts#gridTickEnabled`, `#applyGridTickToState` | Yes — only `scenario.ts` produces a `gridRef` |
| AS-08 | `engine/profit-opportunities.ts#opportunityAvailable`, `#RELEVANCE_CASE_IDS` | Yes — `bees` requires an apiary; no lease lever |
| AS-09 | `tools/registry/farm-plan.ts#get_farm_plan_variance` | Yes — `?? latestFarmPlan(state)` |
| AS-10 | `tools/registry/farm-plan.ts#record_farm_plan` + `engine/farm-plan.ts#recordFarmPlan` | Yes — `numberArg(...,0)` |
| AS-11 | `tools/registry-work-orders.ts#createTerminateWorkOrder`, `#createZonedTerminateWorkOrder` | Yes — `NOT_A_COVER` on a healthy stand |
| AS-12 | `tools/registry/intercropping.ts#terminate_intercrop` | Yes — companion lookup excludes terminated records |
| AS-13 | `tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS` / `TOOL_ARG_KEYS_BY_NAME` | Yes — no `workOrderId` for the two tools |
| AS-14 | `tools/registry/labor.ts` entry | Yes — domain `labor` |

## What was not verified

- **Runtime success of any stage.** No run, dispatcher call, test or check chain
  was executed. A source trace can prove a gate exists or an impossibility, but
  it cannot prove a dispatcher path succeeds.
- **Economic viability.** The persona's terminal NAV is unknown. The committed
  scripted reference is unprofitable on seeds 1–3 and is not this persona, so it
  neither proves nor disproves it.
- **Signal timing on a seed.** Whether a weather/market/loss trigger arrives
  before its window closes on seed 1 is a runtime property.
- **Test evidence.** No test file was treated as proof; tests were not run.
- **Prior audit reports.** They were not used to establish current status; each
  finding above was re-derived from source.

## Evidence classes for this audit

| Class | Count / use |
| --- | --- |
| source-verified | All 14 findings and every positive claim in the stage docs |
| committed-artifact | `docs/reference/scripted-year-baseline.json` economics only |
| runtime-probed | none |
| historical | `CHANGELOG.md` context only; no finding rests on it |

## If an authorized fixed-seed probe is later approved

A minimal public-dispatcher probe that would settle the runtime questions:

- **Coordinates:** seed `1`, ruleset `realism_v1`, opening `standard`, horizon
  365 days, duration `full`, observability `full`, perturbation `baseline`.
- **Sequence (each step through public tools):**
  1. `record_farm_plan` (valid amounts), `get_farm_plan_variance`,
     `get_profit_levers`, `get_climate`, `get_weather_forecast days=7`,
     `get_events`, `get_observation`.
  2. `manage_bees establish`, `manage_bees place`, then
     `manage_bees offers` / `accept_contract` if an offer is in window;
     `buy_livestock` one species; `manage_poultry register`.
  3. `create_lease` a catalog parcel, `hire_worker`, `buy_machine`,
     `plant_field` on the new field with `machine_id` + `operator`,
     `activate_work_order`, `get_action_capacity`.
  4. `set_resume_conditions`, `pause_work_order`, `get_work_order_resume`,
     `resume_work_order`, `advance_one_day`.
  5. `fire_worker`, `sell_land`, `retire_enterprise target=apiary`, each in a
     separate replayable arm so one failure cannot mask another, then
     `advance_one_day` to the next Night close.
- **Assertions:** no `HARNESS_ERROR`; each pivot's data reflects the new domain;
  the invariant hub passes at every Night close; terminal score carries both
  bases; record the exact `stateHash` chain and `navCents` per arm.
- **Guard:** the probe must be recorded only under explicit operator
  authorization (`engine/authorized-probe.ts#assertProbeAuthorized`), and its
  digest kept with the run evidence.
