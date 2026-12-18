# Stage 1 - Activation

**Audit header:** seed `1` (designated) · ruleset `realism_v1` · opening `standard` · horizon 365 days / 1,460 ticks · persona: dairy + greenhouse + apiary · source-only, runtime **not re-probed**.

## What the agent must be able to do

Activate dairy, greenhouse and apiary from the canonical opening, with each contributing work
without starving the others. The opening is intentionally lean: one leased 40-acre field `F-001`,
one 60-head **layer** herd `H-001`, a starting fleet, six structures (barn, machine shed, grain
bin, fuel tank, water system, fence) plus grain-bin/silo infrastructure assets, four inventory
lots, a 5,000,000c operating line and 10,000,000c cash (`src/farmbench/engine/scenario.ts#buildStartingState`:540-833, `LIVESTOCK` 223-237, `STARTING_CASH_CENTS` 82, `apiary: []` 790). There is **no dairy herd, no colony, no MMP, no greenhouse seam and no flowers seam** at opening.

`activeDomains` can only return `farm, livestock, apiary, bees, machinery, storage, manure,
aquaculture` (`active-domains.ts#activeDomains`:11-35). There is no `dairy`, `greenhouse` or
`flowers` predicate. Consequently at opening the active set is `farm, livestock (layer),
machinery, storage`; apiary/bees activate only once colonies exist, dairy work is served by the
`livestock` domain, and greenhouse is a per-field protected-cultivation seam rather than a
domain (TESC-03).

## Evidence matrix

| Step | Public tool / action and schema | Registration and availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Read active domains | not a tool; capability projection from state | `hasDomain` called by `availableToolsForState` (registry.ts:1067) and dispatcher (dispatcher.ts:1266) | `activeDomains` | none | called at phase dispatch and by capability reports | `state.livestock`, `state.apiary`, fleet, structures, MMP, ponds | `domainCapabilityMap` → `observe.ts:4368`, `observe-alerts.ts:1844`; `enterpriseCapabilityReport` → UI session view | none | `src/farmbench/engine/active-domains.ts#activeDomains`/`#domainCapabilityMap`/`#enterpriseCapabilityReport` | source-verified |
| Open standard scenario | no tool; run configuration | `resolveRunConfig` → `realism_v1` only | `buildStartingState` | builds opening state | tick starts from this state | layer herd, empty apiary, fleet, structures, cash; `assertStateInvariants` on each commit | opening observation | opening cash/inventory ledger | `src/farmbench/engine/scenario.ts#buildStartingState`:540-833 | source-verified |
| Activate dairy | `buy_livestock` (`speciesId`/`species`, alias group in `REQUIRED_TOOL_ARGS`), `buy_machine` (parlor/tank), `collect_products` | one entry each; `livestock` prerequisite gates livestock tools; fleet tools domain `machinery` | livestock / machinery handlers | adds herd + machines; `dairyBootstrapPath` documents order herd → parlor/tank → collect | Night dairy pass via `runNightDomainPasses` | `state.livestock`, machinery; `BULK_TANK_CAPACITY_L` cap and cooler seam | herd status, dairy status | milk product lot / cash on sale | `src/farmbench/engine/dairy-operations.ts#dairyBootstrapPath`:68-121; `src/farmbench/tools/livestock/livestock.ts#buy_livestock`:106 | source-verified |
| Activate greenhouse | `manage_greenhouse` (`action` values `enable|disable|service|scout|climate|release|status`; `fieldId`/`field_id`) | exactly one entry, domain `field_work`, phase `M/A/E`, **no `prerequisite`**: available from opening | `tools/registry/greenhouse.ts` switch | `enableGreenhouseClimate` writes a field-local seam; `ENABLING_TOOL_REQUIRED` before climate/beneficial actions | `advanceGreenhouseNight` in `runNightDomainPasses`:544 | field greenhouse seam, `fault.untilDay` absolute ordinal | `greenhouseAlerts`, `transplantAlerts` | no per-enterprise ledger; cooler cost is a separate farm-level posting | `src/farmbench/tools/registry/greenhouse.ts#greenhouseToolEntries`:40-285; `src/farmbench/engine/greenhouse-climate.ts` | source-verified |
| Activate apiary | `manage_bees` (`action` includes `establish`; `hiveCount`, catalog `max_colonies`); `get_bee_treatment_guard` | `manage_bees` domain `apiary`, `get_bee_treatment_guard` domain `bees`; **no tool declares `prerequisite:'apiary'`**, so both are advertised at opening while domains are inactive | apiary/bees handlers | `establish` appends colonies, posts `apiary`/`cash` ledger pair | apiary system via global tick set | `state.apiary`; `enterpriseCapabilityReport` row shows `active:false` until colonies exist | `get_bee_treatment_guard` returns `UNKNOWN_ID` + enabling tool `manage_bees action:establish` | colony value in `apiary` NAV bucket | `src/farmbench/tools/livestock/apiary.ts#manage_bees`:46; `src/farmbench/tools/livestock/bees.ts#get_bee_treatment_guard`:23-48; `registry-livestock-bees.ts`:273-353 | source-verified |
| Tick set | no public tool | one `expectedSystems` set asserted on every phase tick | `runTick` | runs the declared 16 systems | `CANONICAL_SYSTEM_ORDER`: clock, climate, events, scheduler, agronomy, livestock, apiary, aquaculture, machinery, labor, markets, supplyShocks, competitors, finance, scoring, observation | no dairy/greenhouse/flowers slot; `standardSystemNames` conditions on `options.animals`/`options.apiary`, not state domain presence | dispatcher `expectedSystems` | one scoring pass per tick | `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`:26-43 / `#runTick`:83-120; `src/farmbench/engine/systems.ts#standardSystemNames`:131-149 | source-verified |
| Night domain passes | no public tool | global labour Night system | `runNightDomainPasses` | runs flower, greenhouse, herd-work, species-chore, work-window and other passes in one ordered chain | `createLaborSystem` (`systems.ts:193`) | domain seams advanced once at Night | alerts/notices | some passes post (e.g. finance sweeps), others observe-only | `src/farmbench/engine/labor-system.ts#runNightDomainPasses`:520-559 | source-verified |

## Gate assessment

| Gate | Verdict | Basis |
| --- | --- | --- |
| Exposed | Pass (source) | Each named tool has exactly one registry entry; `TOOL_BY_NAME` throws on duplicates (registry.ts:908-917); no placeholder/shadow entry for these tools. |
| Reachable | Partial (source) | Dairy and greenhouse can be reached from opening; apiary/bees tools are **advertised before colonies exist** and fail with `UNKNOWN_ID`/`NOT_FOUND` rather than a domain gate (TESC-03). `manage_greenhouse` requires its own `enable` action, surfaced by `ENABLING_TOOL_REQUIRED`. |
| Executed | Not verified | No dispatcher probe run; source shows handlers + Night callers are live. |
| Effective | Pass (source) | Each activation writes a persisted seam (`state.livestock`, field greenhouse seam, `state.apiary`) read by later passes and NAV. |
| Observable / recoverable | Pass (source) | `enterpriseCapabilityReport`, `domainCapabilityMap`, `get_apiary_quality`, `get_bee_treatment_guard` disclose active/inactive and enabling tools. |
| Settled / durable | Pass (source) | Colony establishment posts an `apiary`/`cash` pair; herd/machinery are valued in `livestock`/`machinery` NAV buckets. |
| Repeatable | Partial (source) | Repeating `establish` or `enable` is guarded by catalog `max_colonies` / idempotent enable; no second-cycle run was probed. |

## Notes

- The design doc intent is that "optional enterprises activate from state presence, not from
  configuration flags" (**committed-artifact**, `lat.md/state-model.md#Active domains`:41-45).
  Current source honours this for `livestock`/`apiary`/`machinery`/`storage`/`manure`/`aquaculture`
  but has no dairy/greenhouse/flowers domain predicate (TESC-03).
- `activeEnterpriseDomains = activeDomains` (`active-domains.ts:38`) is an alias with no in-source
  caller (source-verified); the live authority is `activeDomains`/`hasDomain`.
- No blocker or money-mint found in this stage; the material gap is the missing per-enterprise
  domain/accounting partition (TESC-03), detailed in `findings-and-fixes.md`.
