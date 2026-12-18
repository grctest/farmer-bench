# Findings and fixes — multi-enterprise pivot

**Verdict: READY-WITH-GAPS.** The pivot is physically live (four registered,
routed, state-mutating tools), domain growth is state-derived with real callers,
the tick-system set is catalog-fixed and asserted every tick, invariants gate the
night close, and `amend: true` re-baselines cleanly. The gaps are in what the
agent can *see* and *learn* from failures: no land domain, incomplete agent
capability rows, an opaque re-baseline refusal, and no committed pivot evidence.

**Evidence labels:** all findings are **source-verified** with a `file#symbol` pair
and its **live-caller chain (including the caller)**. **Runtime-probed: NONE** —
per operator constraint, no tests/harnesses/CI checks and no fixed-seed dispatcher
probe were run; runtime behavior was not re-probed. Each finding therefore cites
static file/symbol evidence rather than an observed probe result.

Counts: **High 1 / Medium 2 / Low 5**.

---

## High

### F1 — Re-baseline refusal is opaque and not automatic

- **Where:** `src/farmbench/engine/farm-plan.ts#recordFarmPlan` duplicate-year
  branch (`farm-plan.ts:109-118`); failure mapping in
  `src/farmbench/tools/registry/farm-plan.ts#farmPlanToolEntries[0].tool.invoke`
  (`registry/farm-plan.ts:51-57`).
- **Live caller chain:** `src/farmbench/runner/dispatcher.ts#invokeToolCore`
  (`dispatcher.ts:1556`) → `farmPlanToolEntries[0].tool.invoke`
  (`registry/farm-plan.ts:28-58`) → `recordFarmPlan` (`farm-plan.ts:94-157`).
- **What is wrong:** the documented "record a revised plan" step is not the
  natural second call. If the agent re-calls `record_farm_plan` for the same year,
  `recordFarmPlan` returns `{ ok:false, code:'PRECONDITION_FAILED' }` and the tool
  emits `{ state, code:'PRECONDITION_FAILED', data:{} }` — no `enablingTool`, no
  existing plan id, no `amend` hint. The mechanism is only described in the tool
  *description* (`registry/farm-plan.ts:26-27`), not in the failure. An agent can
  believe the re-file was lost or the tool is broken.
- **Impact:** the central guarantee of this lens ("record a revised plan … clean
  re-baseline") is reachable but ciphered; a single missed detail makes stage 7
  appear broken.
- **Fix:** on the duplicate-year branch, return a structured failure, e.g.
  `{ ok:false, code:'PRECONDITION_FAILED', data:{ existingPlanId: previous.id,
  enablingTool:'record_farm_plan', hint:'pass amend:true to re-baseline year
  <year>' } }`, extend `FarmPlanResult`'s failure arm accordingly, and have
  `farmPlanToolEntries[0].tool.invoke` spread that `data` instead of `data:{}`.
  Optionally auto-amend when the caller supplies `supersedes` without `amend`.

---

## Medium

### F2 — No `land` domain or capability row, so one pivot leg is unobservable

- **Where:** `src/farmbench/engine/active-domains.ts#activeDomains`
  (`active-domains.ts:11-35`) and `#domainCapabilityMap`
  (`active-domains.ts:49-107`); compare `buy_land` at
  `src/farmbench/tools/registry/leases.ts#tool:767-776` / `invoke:801-969`.
- **Live caller chain:** dispatcher → `buy_land` tool (`leases.ts:801+`) mutates
  `state.land.parcels` and creates a field → `observe.ts#buildObservation`
  (`observe.ts:4367-4368`, called via the dispatcher tool context at
  `dispatcher.ts:1545`) publishes `domains: activeDomains(state)` /
  `capabilities: domainCapabilityMap(state)`. Neither contains `land`.
- **What is wrong:** `lat.md/state-model.md#Active domains:45` enumerates farm,
  livestock, apiary/bees, machinery, storage, manure, aquaculture — no land —
  while `lat.md/land-water.md:13` and the tool make land a first-class ownership
  enterprise. After `buy_land`, `activeDomains` is unchanged: a pivot into land
  cannot be confirmed through the agent's domain/capability fields.
- **Fix:** add a `land` domain in `activeDomains` keyed on an owned parcel
  (e.g. `state.land.parcels.some(p => p.tenure === 'owned')`) and a matching row in
  `domainCapabilityMap` with `present` set from `Array.isArray(state.land?.parcels)`;
  update `lat.md/state-model.md#Active domains` to name it. If land is deliberately
  folded into `farm`, instead add an explicit land-presence field to the
  `Observation` interface (`observe.ts#Observation:2703-2712`) so the purchase is
  observable.

### F3 — Agent-facing capability map omits `farm` and `bees` rows

- **Where:** `src/farmbench/engine/active-domains.ts#domainCapabilityMap`
  (`active-domains.ts:49-107`) has no `farm`/`bees` rows; the complete matrix
  `#enterpriseCapabilityReport` (`active-domains.ts:123-152`) does.
- **Live caller chain:** `dispatcher.ts#invokeToolCore` → `observe.ts#buildObservation`
  (`observe.ts:4368`) sets `capabilities: domainCapabilityMap(state)` — the agent
  path. `enterpriseCapabilityReport`'s only live caller is the dashboard
  (`src/_elysia/app/src/sessions/observation.ts:3216`), not the agent. The gate
  `facade.ts#endPhase` (`facade.ts:334`) → `assertDomainCapabilities`
  (`active-domains.ts:154-163`) also iterates `domainCapabilityMap`.
- **What is wrong:** after establishing bees, `domains` contains `apiary`, `bees`
  and `farm`, but `capabilities` has no row for `bees` or `farm`. The docs
  (`state-model.md:41-45`) promise capability reports distinguish absent from
  misconfigured state, yet the agent sees an incomplete matrix. The complete
  helper is undocumented in `lat.md` and unreachable from the agent.
- **Fix:** point `observe.ts#buildObservation`'s `capabilities` at
  `enterpriseCapabilityReport(state)` (mapping to the `DomainCapability` shape or
  declaring a union), or add `farm`/`bees` rows to `domainCapabilityMap` with
  `present: true` for `farm` and `present: has('apiary')` for `bees`. Document
  whichever helper becomes canonical in `lat.md/state-model.md#Active domains`.

---

## Low

### F4 — Non-dispatcher observations derive `systems` from state, so they change across a pivot

- **Where:** `src/farmbench/engine/observe.ts#observedSystemNames`
  (`observe.ts:3739-3747`), used by `observe.ts#buildObservation:4369` when
  `options.systemNames` is absent.
- **Live caller chain:** `src/farmbench/runner/play.ts:176` and
  `src/farmbench/runner/delegation.ts:123` call `buildObservation(state)` without
  `systemNames`; the main agent path avoids this because
  `dispatcher.ts#invokeToolCore:1545` supplies `systemNames: session.expectedSystems`.
- **What is wrong:** `observedSystemNames` keys `animals`/`apiary` off
  `state.livestock`/`state.apiary`, so those two names appear only after the
  pivot — the observed set changes even though the real tick set is catalog-fixed.
  It also omits events/competitors/supplyShocks relative to `standardSystemNames`.
- **Fix:** default `buildObservation` to `standardSystemNames` of the catalog
  options (or require callers to pass `systemNames`); at minimum have
  `play.ts:176` and `delegation.ts:123` pass the catalog-derived expected set.

### F5 — Plan acreage keys are free-form

- **Where:** `src/farmbench/engine/farm-plan.ts#recordFarmPlan:122-128` and
  `src/farmbench/tools/registry/farm-plan.ts#farmPlanToolEntries[0].tool.invoke:31-38`.
- **Live caller chain:** dispatcher → `farmPlanToolEntries[0].tool.invoke` →
  `recordFarmPlan`.
- **What is wrong:** any non-empty key with a finite non-negative value is
  accepted; typo'd enterprise names become silently meaningless budget rows, and
  `farmPlanBudget`'s `plannedAcreage` sums them without validation
  (`farm-plan.ts:81-91`).
- **Fix:** validate keys against the active-domain vocabulary (or a documented
  enterprise enum) and return `VALIDATION_ERROR` with the offending key; a softer
  option is an advisory `farmplan:unknown_enterprise` alert from
  `farmPlanAlerts`.

### F6 — Global plan cap can block a same-year amendment

- **Where:** `src/farmbench/engine/farm-plan.ts#recordFarmPlan:119-121`,
  `MAX_FARM_PLANS = 12` (`farm-plan.ts:41`, from
  `src/farmbench/engine/state/foundation-seams.ts#FOUNDATION_BOUNDS.maxFarmPlans:11`).
- **Live caller chain:** dispatcher → tool invoke → `recordFarmPlan`.
- **What is wrong:** the cap is checked against all retained plans before any
  pruning of closed years; a long season of amendments can be refused with
  `RECORD_CAP_EXCEEDED` even though the current year has room.
- **Fix:** prune/compact superseded plans from closed years before applying the
  cap, or scope the cap to the current year while retaining only the latest plan
  per past year.

### F7 — No committed fixed-seed pivot-evidence artifact

- **Where:** no driver/test in the checkout asserts the three properties together;
  the reference year is NAV-only (`docs/reference/scripted-year-baseline.json`).
  Prior report in this folder made the same observation.
- **What is wrong:** nothing committed would catch a regression in domain growth,
  system-set invariance or plan re-baselining for this slice. (This audit did not
  run the probe, per operator constraint.)
- **Fix:** add a `--seed 1` dispatcher/script probe that files a plan, calls the
  four purchases, and asserts (a) `activeDomains` gains
  `livestock, apiary, bees, machinery` (+ `land` once F2 is fixed), (b)
  `session.expectedSystems` is byte-identical before/after, and (c)
  `latestFarmPlan(...).supersedes === firstPlan.id`.

### F8 — Dead compatibility export `activeEnterpriseDomains`

- **Where:** `src/farmbench/engine/active-domains.ts#activeEnterpriseDomains:38`.
- **What is wrong:** exported as an alias of `activeDomains` "for older callers"
  (`lat.md/state-model.md#Active domains:45`), but a repo-wide search finds no
  caller anywhere in the checkout. Per the prompt's rule, a published helper with
  no live caller is a defect. (Other audits in `prompt_results/` independently
  flagged the same dead alias.)
- **Fix:** delete the export, or use it at one real call site (e.g. have
  `observe.ts#buildObservation` consume `activeEnterpriseDomains`) and update the
  doc to name that caller.

---

## Verified working (not findings)

- **Four pivot tools registered, routed, state-mutating.** Master registry
  `src/farmbench/tools/registry.ts#TOOL_REGISTRY` includes leases:177,
  farm-plan:184, machinery:189, livestock:199, apiary:203; dispatcher
  `invokeToolCore` routes and gates them (`dispatcher.ts:1242-1283,1556`). Each
  appends real state and posts a ledger entry (stages 3).
- **Domain growth has live callers.** `activeDomains`/`domainCapabilityMap` are
  consumed by `dispatcher.ts:1266,1274`, `registry.ts:1065-1074`,
  `observe.ts:4367-4368`, `facade.ts:220,280,334,384`, and
  `observe-alerts.ts:1844` — not published-only helpers.
- **System-set invariance is enforced.** `phase-advance.ts:116` →
  `facade.ts#endPhase:326-344` → `tick.ts#runTick:90-92` →
  `#assertSameSystemSet:127-141`, with the expected set built from catalog
  options (`dispatcher.ts:466-467`, `systems.ts#standardSystemNames:131-149`).
- **State validity is gated.** Summary tier every tick (`tick.ts:109-118`), full
  hub plus `assertDomainCapabilities` at night close (`facade.ts:329-335`), and on
  run creation/restore/zone commits (`facade.ts:218-220,278-280,378-385`).
- **Re-baselining works with `amend: true`.** `recordFarmPlan:112-143` sets
  `revision`/`supersedes`; `latestFarmPlan:203-224` resolves the baseline;
  queryable via `get_farm_plan_status`/`get_farm_plan_variance` and the
  observation's `farmPlan` (`observe.ts:4021,4373`).
- **No generic activation tool exists** (repo-wide grep for
  `activate_enterprise`/`enable_domain`/`activate_domain` is empty), matching the
  scope guardrail: pivots go through concrete purchases only.

---

## Resolved since prior audit

The prior report in this folder (dated 2026-12-16) is treated only as a historical
lead. Checking git history, **no commit after that timestamp touched** `active-domains.ts`,
`farm-plan.ts`, `tick.ts`, `systems.ts`, `facade.ts`, `observe.ts`, or the farm-plan
registry (`git log --since='2026-12-16 15:32:00'` on those paths is empty). Accordingly:

- **Nothing in this slice was resolved since the prior audit.** Its F1–F6 were
  re-derived from current source and still stand (prior F1 opaque re-baseline →
  this F1; prior F2 no land domain → this F2; prior F3 missing capability rows →
  this F3; prior F4 free-form plan keys → this F5; prior F5 cap → this F6; prior
  F6 no evidence artifact → this F7). This audit restates each with an exact
  live-caller chain and adds two findings absent from the prior list: this F4
  (non-dispatcher `observedSystemNames` divergence) and this F8 (dead
  `activeEnterpriseDomains` alias).
- **Partial mitigation that predates the prior report, not a new fix:**
  `enterpriseCapabilityReport` (`active-domains.ts:123-152`, introduced
  2026-12-14) does provide `farm`/`bees` rows, but only the dashboard calls it
  (`src/_elysia/app/src/sessions/observation.ts:3216`); the agent path still uses
  `domainCapabilityMap`, so the agent-facing gap (this audit's F3) remains open.
- **Newly recorded this run:** F4 (non-dispatcher `observedSystemNames` divergence)
  and F8 (dead `activeEnterpriseDomains` alias) — both were present in source but
  not in the prior report's finding list.
