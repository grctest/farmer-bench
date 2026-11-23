# Findings and fixes — activated-domain coverage

Severity order: Critical → High → Medium → Low. No Critical finding was observed: no activation path crashes or corrupts state. Every finding cites a file/symbol pair with its live-caller chain (including the caller) or a fixed-seed `--seed 1` probe that produced the observed result. Probe outputs are summarized in [README.md](README.md); scripts/results live under `/tmp/opencode/probe-interaction-10/`.

---

## F1 — High: the `manure` domain becomes active and validated but has no opportunity at all

**File/symbol:** `src/farmbench/engine/profit-opportunities.ts#PROFIT_OPPORTUNITIES:16-307` — 47 levers, none with id `manure`; `#opportunityAvailable:309-407` and `#opportunityRelevance:409-523` have no manure case, so even a hypothetical entry would fall to `default: true` / `default: 0`.

**Live-caller chain:** `src/farmbench/engine/observe.ts#buildObservation:1120` (slice at 1215–1222) ← `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`get_observation`); `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries:17-40` invoke at line 27 (`get_profit_levers`); `src/farmbench/providers/prompt.ts:171` (provider prompt). All three consume the same catalog, so the gap reaches every agent-facing surface.

**`--seed 1` probe:** `probe-manure-observe.ts` injected an MMP (`initialFiledAt`) into state: `injectedDomains` → `['farm','livestock','machinery','storage','manure']`, `assertStateInvariants` passed (`invariantOk: true`), yet `injectedHasManureOpportunity: false` and `injectedOpportunityTop8` was unchanged. Separately, `file_report {reportType:'mmp'}` returned `PREREQUISITE` with `effectiveAnimalUnits: 400` against `MMP_ANIMAL_UNIT_THRESHOLD = 500` (`src/farmbench/engine/manure-management.ts:11,89-102`), so the domain cannot even be activated through tools at seed 1.

**Impact:** a real optional domain is stored, validated and displayed in `domains`, but the agent has no discoverable action for it — the headline "invisible domain" of this lens.

**Fix:** (1) add a `manure` entry to `PROFIT_OPPORTUNITIES` (tool e.g. `manage_manure action=register`/`apply`, `requires` an MMP or facility) plus cases in both switch functions keyed on `compliance.manureManagementPlan.initialFiledAt`/`compliance.manureFacilities`; (2) make activation reachable by adding a tool that raises `animalUnitCapacity` into `extendedSystems.compliance.manureFacilities` (or lower the standard opening gate below herd-cap-reachable AU) and add a seed-1 probe that files MMP through `file_report`; (3) add a regression asserting `activeDomains(state).includes('manure') ⇒ visibleProfitOpportunities(state).some(o => o.id === 'manure')`.

---

## F2 — High: `runNightAutomations` has no execution seam for apiary/bees, machinery or aquaculture

**File/symbol:** `src/farmbench/engine/automation.ts#runNightAutomations:59-281` — rules at 71–73, irrigation branch 76–199, all non-irrigation rules require `assetForRule` (203–211) or a continuous asset (256–279), returning `no_execution_seam` otherwise. `src/farmbench/engine/automation-assets.ts#AUTOMATION_ASSET_KINDS:14-24` lists nine kinds; none targets colonies/honey, machinery or fish ponds. `src/farmbench/engine/state/advanced-systems-state.ts#AUTOMATION_RULE_KINDS:355-361` lists five rule kinds; none is domain-specific to those three.

**Live-caller chain:** `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem:981` calls `runNightAutomations` at 989–996 when `phase === 'night'`; `src/farmbench/engine/systems.ts:154` registers the scheduler system; `src/farmbench/engine/tick.ts#runTick` reaches it via `createStandardSystems`. Notices from executions are posted at `scheduler/index.ts:998-1004`.

**`--seed 1` probe:** `probe-night.ts` with active `farm, livestock, apiary, bees, machinery, storage, aquaculture` → `noSetupExecutions: []`. Enabling all five rule kinds → `withRulesExecutions` = 4× `no_execution_seam` plus `irrigation_timer` `above_threshold`. Buying all affordable assets (`auto_feeder, auto_scraper, ventilation_controller, irrigation_controller`) → `withAssetsExecutions` executes only those four (plus continuous irrigation); no execution references apiary/bees, machinery or aquaculture.

**Impact:** three real domains are stored in state and shown in `domains` but the night clock never touches them; their coverage is cosmetic for the whole 365-day season.

**Fix:** (1) add asset kinds with profiles in `AUTOMATION_ASSET_PROFILES` (`automation-assets.ts:53-157`) and matching effects in `src/farmbench/engine/automation-effects.ts#applyAutomationEffect:445-490` for apiary (honey/collection), aquaculture (pond feed/health) and machinery (overnight charge/maintenance); (2) add an explicit `domain_active_no_rule` execution at activation so the clock records the gap; (3) add a seed-1 regression that activates those domains and asserts ≥1 night execution per domain after buying the corresponding asset.

---

## F3 — High: `machinery` and `storage` levers are advisory-only and never surface after activation

**File/symbol:** `src/farmbench/engine/profit-opportunities.ts` — `storage` entry at lines 59–64 (`store_root_crop`) has no `opportunityAvailable` case (falls through to `default: true` at 404–406) and no `opportunityRelevance` case (falls through to `default: 0` at 520–522); `bootstrap_machine` at lines 228–233 is grouped into availability `cashCents > 0` (381–388) but has no relevance case (default 0).

**Live-caller chain:** same three callers as F1: `buildObservation:1120` → observation top-8 (`observe.ts:1215-1222`), `get_profit_levers` (`profit-levers.ts:27`), provider prompt (`prompt.ts:171`). `MAX_OBSERVED_OPPORTUNITIES = 8` (`observe.ts:44-45`) means a relevance-0 lever is only visible when fewer than eight higher-relevance levers exist — never at seed 1.

**`--seed 1` probe:** `probe-activation.ts` — opening and post-`buy_machine`/post-`build_root_storage` snapshots have byte-identical `obsTop8`; `leverIds` contains `storage` and `bootstrap_machine` but neither appears in any snapshot's ranked list.

**Impact:** two domains that are active from the opening (and can be expanded) have no decision-changing opportunity; the agent cannot see that adding storage or machinery unlocks drying/capacity.

**Fix:** add real cases to `opportunityAvailable` and `opportunityRelevance`: `storage` → relevant when a structure exists and a wet/bu lot is on hand; `bootstrap_machine` → relevant when machinery is the binding scheduler constraint (`capacityResourcesForState`) or when `prerequisite`-gated work orders were queued. Add a seed-1 assertion that buying a machine/structure changes the ranked opportunity set.

---

## F4 — Medium: the observation has no per-domain coverage status

**File/symbol:** `src/farmbench/engine/observe.ts#buildObservation:1208-1234` publishes `domains` (line 1223) and `opportunities` (1215–1222) but no validator/night field; `src/farmbench/engine/observe.ts:1987-1995` uses `domainCapabilityMap` only for `enabled && !present` misconfiguration alerts.

**Live-caller chain:** `domainCapabilityMap` is `src/farmbench/engine/active-domains.ts#domainCapabilityMap:49-107`, also used by `assertDomainCapabilities` (`active-domains.ts:110-118`) ← `src/farmbench/engine/facade.ts:155,211,271`. No caller computes coverage by domain.

**`--seed 1` probe:** `probe-manure-observe.ts` — `observationKeys` lists 33 keys with `domains` and `opportunities` but no automation/validator/night key; `observationHasNightStatus: false`. An active-but-uncovered domain produces no alert.

**Fix:** add a `domainCoverage` view to `buildObservation` and a `get_domain_coverage` read-only tool in `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`, derived from an explicit domain→(validator, opportunity ids, night kinds) map; emit an alert for each active domain missing any seam.

---

## F5 — Medium: the opportunity slice is zero-sum and caps at 8 while docs say 4

**File/symbol:** `src/farmbench/engine/observe.ts#MAX_OBSERVED_OPPORTUNITIES:44-45` (=8) applied at line 1216; `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities:526-540` sorts all 47 levers by relevance, so high-relevance domain levers displace unrelated ones. `lat.md/tools.md#Observations:24` documents "up to four".

**Live-caller chain:** `buildObservation:1120` → `.slice(0, MAX_OBSERVED_OPPORTUNITIES)` at 1215–1216 → dispatcher `get_observation`; `providers/prompt.ts:171` iterates the *full* `visibleProfitOpportunities` list, so prompt and observation disagree on breadth.

**`--seed 1` probe:** `probe-activation.ts` — aquaculture activation inserted `pond` at slot 8 and dropped `soil_test` and `precision`; `get_profit_levers` still returned all 38 available ids, so the agent's two surfaces present different coverage.

**Fix:** guarantee one visible entry per active domain (e.g. group the top-8 by domain before slicing) and align the cap with docs by exporting `MAX_OBSERVED_OPPORTUNITIES` and referencing it from `lat.md/tools.md#Observations`; have the prompt consume the same ranked slice as the observation.

---

## F6 — Medium: settlement emits no per-domain coverage evidence, and `no_execution_seam` is advisory

**File/symbol:** `src/farmbench/engine/automation.ts#runNightAutomations:203-211,232-240` returns `applied:false, reason:'no_execution_seam'`; `src/farmbench/engine/scheduler/index.ts:998-1004` converts executions to notices only. `src/farmbench/engine/observe.ts#buildObservation` has no persisted coverage summary.

**Live-caller chain:** `createSchedulerSystem:981,989-1004` ← `systems.ts:154` ← `runTick`; the resulting notices flow into `buildObservation` alerts but post no ledger entry and change no domain state.

**`--seed 1` probe:** `probe-night.json` — `withRulesExecutions` records four `no_execution_seam` outcomes; `probe-manure-observe.json` — active manure domain produced `nightExecutions: []`. `seed1-run.json` emits only `steps`, `finalHash`, `navCents` — no domain coverage field.

**Fix:** emit a `domainCoverage` summary in the `farmbench run` result and archive manifest (validator ran, opportunity ids surfaced, night executions per domain), and make `no_execution_seam` a priced, auditable record when a domain is active and uncovered.

---

## F7 — Low: `activeEnterpriseDomains` is a published alias with no live caller

**File/symbol:** `src/farmbench/engine/active-domains.ts#activeEnterpriseDomains:38` (`export const activeEnterpriseDomains = activeDomains;`).

**Evidence:** a repository-wide search for `activeEnterpriseDomains` matched only its own definition; every live consumer imports `activeDomains`/`hasDomain` directly (`observe.ts:12`, `registry.ts:2`, `dispatcher.ts:11`).

**Impact:** low — misleading API surface; exactly the "published helper with no live caller" pattern the lens asks to flag.

**Fix:** delete the alias, or route `availableToolsForState` and `buildObservation` through it so it has a live caller, then regenerate `src/farmbench/api-manifest.json`.

---

## F8 — Low: doc/code drift on the opportunity cap and on opportunity rotation

**File/symbol:** `lat.md/tools.md#Observations:24` ("up to four") vs `src/farmbench/engine/observe.ts#MAX_OBSERVED_OPPORTUNITIES:44-45` (=8); `lat.md/agent-readiness.md:15` records "the four-item opportunity slice never rotates to newly active domains", but `visibleProfitOpportunities` now recomputes fresh and the seed-1 probe observed rotation (`bees`, `pond` entering the slice).

**Impact:** low — an agent or auditor reading the docs will mis-estimate the observation surface and may re-report an already-fixed defect.

**Fix:** update `lat.md/tools.md#Observations` and `lat.md/agent-readiness.md` to the implemented behavior (8-slot recomputed slice) and link the cap constant; keep the knowledge graph as a current snapshot per the post-task checklist.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | High | Active `manure` domain has no opportunity id and cannot be activated via tools at seed 1 |
| F2 | High | No night automation seam for apiary/bees, machinery or aquaculture; live tick emits zero executions |
| F3 | High | `storage`/`bootstrap_machine` levers have relevance 0 and never enter the 8-slot observation |
| F4 | Medium | Observation exposes `domains`/`opportunities` but no per-domain validator/opportunity/night status |
| F5 | Medium | 8-slot relevance slice is zero-sum and disagrees with the documented "up to four" and the prompt |
| F6 | Medium | Settlement emits no per-domain coverage evidence; `no_execution_seam` is advisory only |
| F7 | Low | `activeEnterpriseDomains` published alias has no live caller |
| F8 | Low | Doc/code drift on opportunity cap and on the previously-fixed rotation gap |
