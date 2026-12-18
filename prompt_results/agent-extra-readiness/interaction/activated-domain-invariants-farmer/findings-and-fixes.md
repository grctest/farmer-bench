# Findings and fixes — activated-domain coverage

**Verdict: READY-WITH-GAPS.** All eight real domains derive from state presence,
are validated by the single invariant hub, and have some Night mutation on a
live tick. Opportunity and standing-automation coverage are uneven, the
capability guard is tautological, and agent-visible coverage evidence is
incomplete.

**Evidence policy:** source-verified static traces with live-caller chains.
**Runtime-probed: none** — per operator constraint, no tests and no fixed-seed
`--seed 1` dispatcher probe were run, and no live model/provider was called.
The prior report in this folder was treated as a historical lead only.

Severity counts: **1 High, 5 Medium, 3 Low**.

---

## High

### F1 — Manure activates but has no profit opportunity at all

- **Evidence (file/symbol + live caller chain):**
  `src/farmbench/engine/active-domains.ts#activeDomains` (:25–30) activates
  `manure` on `compliance.manureManagementPlan.initialFiledAt`. The catalog
  `PROFIT_OPPORTUNITIES` (`src/farmbench/engine/profit-opportunities.ts:25–416`),
  `AVAILABILITY_CASE_IDS` (:418–482), `RELEVANCE_CASE_IDS` (:947–1011), and the
  switches in `opportunityAvailable` (:506–733) and `opportunityRelevance`
  (:776–944) contain **no manure id**. Live callers of the slice:
  `src/farmbench/engine/observe-views.ts:5337` → `buildObservation` →
  `get_observation` tool (`tools/registry/observe.ts:338`) → provider prompt
  (`providers/prompt.ts#render`, :627/:670);
  `src/farmbench/tools/registry/profit-levers.ts#get_profit_levers` :31;
  `src/farmbench/providers/prompt.ts:360` (tool-name priority);
  `src/_elysia/app/src/sessions/observation.ts:3210`, :6019.
- **Impact:** a filed MMP makes the domain green in `Observation.domains` but
  `get_profit_levers` and the observation opportunity feed offer nothing that
  acts on the filed plan or stored manure. This is precisely an active domain
  invisible to the agent's decision surface.
- **Exact fix:** add a `manure` entry to `PROFIT_OPPORTUNITIES` with a real tool
  (e.g. `apply_manure` / pollution-rider activation on a filed MMP plus stored
  manure), add its case to `opportunityAvailable` and `opportunityRelevance`,
  and add its id to `AVAILABILITY_CASE_IDS` and `RELEVANCE_CASE_IDS`. The
  module-load guards `assertOpportunityAvailabilityCoverage` (:504) and
  `assertOpportunityRelevanceCoverage` (:1033) will then enforce completeness.

## Medium

### F2 — `runNightAutomations` has no rule kind or asset for apiary/bees or aquaculture

- **Evidence (file/symbol + live caller chain):**
  `src/farmbench/engine/state/advanced-systems-state.ts#AUTOMATION_RULE_KINDS`
  (:371–378) has six kinds (no hive/pond); `src/farmbench/engine/automation-profiles.ts#AUTOMATION_ASSET_PROFILES`
  (:58–165) has nine asset kinds (no apiary/aquaculture);
  `src/farmbench/engine/automation-effects.ts#applyAutomationEffect` (:1002–1048)
  has no bee/pond case. Live caller of the Night loop:
  `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` :2307–2314
  (`phase === 'night' ? runNightAutomations(...) : ...`). Their real Night
  effects live in *other* TickSystems: `src/farmbench/engine/bees.ts#createApiarySystem`
  (:1052, wired at `systems.ts:185–186`) and
  `src/farmbench/engine/systems.ts#createAquacultureSystem` (:116–126, :141).
- **Impact:** under §3.5's strict reading, "standing night automations operate
  on each newly active domain" is false for apiary, bees and aquaculture; those
  domains are covered only by their own tick systems. The Evening prompt
  (`src/farmbench/providers/prompt.ts:641`) additionally claims "standing
  drying/manure rules resolve", which does not match the six real rule kinds.
- **Exact fix:** either add an asset profile + rule kind + `applyAutomationEffect`
  case for a hive feeder/monitor and a pond aerator (with real state mutation),
  or narrow the documented claim and correct `providers/prompt.ts:641` to name
  the actual rule kinds and the generic `overnight_work_continuation` asset
  path used for manure/drying.

### F3 — Night execution status is written to state but not exposed to the agent

- **Evidence (file/symbol + live caller chain):**
  `src/farmbench/engine/automation.ts#runNightAutomations` writes
  `extendedSystems.lastAutomationNight.executions` (:862–874); the scheduler
  mirrors them into notices (:2316–2338). But
  `src/farmbench/tools/registry/operations.ts#get_automation_status` data block
  (:888–926) omits `lastNight`, `src/farmbench/engine/observe.ts#buildObservation`
  has no `lastAutomationNight` field, and the only projection is the dashboard
  helper `src/farmbench/engine/observe-views.ts#projectAutomationView` (:2711–2767,
  `lastNight` at :2762). Both `get_automation_status` (operations.ts:878) and
  `get_observation` (`tools/registry/observe.ts:338`) are live provider tools.
- **Impact:** an agent cannot tell whether a domain's Night effect actually ran
  (`applied`, `no_execution_seam`, `power_unavailable`, `no_enabled_rule`), so
  coverage cannot be confirmed from the public tool surface.
- **Exact fix:** add `lastNight: state.extendedSystems?.lastAutomationNight ??
  null` to the `get_automation_status` data object in operations.ts (mirroring
  `projectAutomationView`), and/or add a bounded `automationNight` slice to
  `buildObservation`.

### F4 — `assertDomainCapabilities` is a tautology: the capability guard cannot fail

- **Evidence (file/symbol + live caller chain):**
  `src/farmbench/engine/active-domains.ts#assertDomainCapabilities` (:155–163)
  throws only on `enabled && !present`. `domainCapabilityMap` (:49–107) derives
  `enabled` from `activeDomains(state)` (:52–53) and `present` from the *same*
  state predicates used by `activeDomains` (:11–35): livestock `enabled =
  livestock.length > 0` vs `present = Array.isArray(state.livestock)` (:56–59);
  manure and aquaculture use literally identical expressions for both (:80–95);
  apiary, machinery, storage and `extendedSystems` are equivalent. No reachable
  state satisfies `enabled && !present`. Live callers:
  `src/farmbench/engine/facade.ts#createRun` :220 and :280, :334, :384.
- **Impact:** the guard documented as "fails if a dependent system runs without
  its domain" (`lat.md/state-model.md#Active domains`) cannot detect that
  failure. A newly active domain gets no independent proving-seam check, so
  capability coverage is cosmetic at the facade boundaries.
- **Exact fix:** give `domainCapabilityMap` an independent `present` signal
  supplied by the dependent system (not derived from `activeDomains`) — e.g.
  compare a system name in `options.systemNames`/`standardSystemNames` against
  its proving state seam — so the throw becomes reachable; add a test that an
  enabled domain with missing state is rejected.

### F5 — `enterpriseCapabilityReport` reports "present" without evidence for `farm`/`bees`

- **Evidence (file/symbol + live caller chain):**
  `src/farmbench/engine/active-domains.ts#enterpriseCapabilityReport` (:123–152)
  returns `present: capability === undefined ? isActive : capability.enabled &&
  capability.present` (:139–142). `domainCapabilityMap` (:49–107) has no `farm`
  or `bees` row, so those two are reported present merely because they are
  active. Live caller: `src/_elysia/app/src/sessions/observation.ts:3216` (the
  dashboard readiness table, :3209–3227); the agent-facing
  `src/farmbench/engine/observe.ts#buildObservation` publishes
  `capabilities: domainCapabilityMap(state)` (:4368), which omits those rows
  entirely.
- **Impact:** the report's stated purpose — distinguishing intentionally
  absent state from misconfigured state — is defeated for `farm`/`bees`, and
  the agent's capability view under-reports its own `domains` list.
- **Exact fix:** add `farm` and `bees` rows to `domainCapabilityMap` with
  concrete evidence (`fields.length > 0`; `apiary.length > 0`), and change the
  fallback to `present: false` with a `"no capability seam"` note rather than
  `isActive`.

### F6 — Opportunity relevance duplicates activation and diverges from `activeDomains`

- **Evidence (file/symbol + live caller chain):**
  `src/farmbench/engine/profit-opportunities.ts#opportunityRelevance` (:752–945)
  recomputes its own activation flags (`apiaryActive`, `herdActive`,
  `diversifiedActive`, `pondCount`, :756–775) instead of consuming
  `activeDomains`. `storage` relevance is `state.inventory.length > 0 ? 23 : 0`
  (:815–816) while the storage domain activates on `structures`
  (active-domains.ts:22–24); `bootstrap_machine` is 8 when cash > 0 (:868–870)
  with no lever keyed to an existing fleet; `pond` is 25 only when ponds already
  exist (:875–876), so a newly active aquaculture domain gets no rotation boost
  and loses the tie-break to generic 25-valued levers (:863–866). Live callers:
  `visibleProfitOpportunities` (:1036) from `observe-views.ts:5337`,
  `providers/prompt.ts:360`, `profit-levers.ts:31`.
- **Impact:** `lat.md/tools.md#Observations`' "newly active domains rotate into
  view" holds only for very high static weights (bees 35, dairy/poultry 31).
- **Exact fix:** import `activeDomains`/`domainCapabilityMap` in
  `profit-opportunities.ts` and derive `apiaryActive`, `herdActive`, etc. from
  that single authority; add a "became active since last observation" boost
  (stored on the session, not in `FarmState`) and raise `pond` above the generic
  25 band when aquaculture activates.

### F7 — Opportunity slice can be stripped from the provider prompt; preservation flag has no caller

- **Evidence (file/symbol + live caller chain):**
  `src/farmbench/engine/observe.ts#selectObservedOpportunities` (:726–746) caps
  at `MAX_OBSERVED_OPPORTUNITIES = 8` (:131) with one reserved sell-side slot
  (`PERSONA_CRITICAL_OPPORTUNITY_IDS`, :134–147; slots 1, :150).
  `src/farmbench/providers/prompt.ts` trim step 'opportunities' (:836–845)
  clears the slice when the prompt exceeds budget; the floor re-preservation
  (:894–899) runs only for `preserveDecisionSections === true`, an option
  defined at :123 with **no caller anywhere in `src/`**. Live rendering chain:
  `providers/prompt.ts#render` (:614–679) → `buildPrompt` trim loop (:873–881).
- **Impact:** on a long 365-day observation the opportunity rows can disappear
  from the agent's prompt entirely; only the `get_profit_levers` tool and the
  lever tool names in "Available tools" survive.
- **Exact fix:** wire `preserveDecisionSections: true` at provider `buildPrompt`
  call sites, or re-preserve up to eight opportunities unconditionally in
  `truncatePromptToFloor`; reserve one slot per active domain in
  `selectObservedOpportunities` and publish each row's `relevance`.

## Low

### F8 — `activeEnterpriseDomains` is a dead compatibility alias

- **Evidence (file/symbol + live caller chain):**
  `src/farmbench/engine/active-domains.ts#activeEnterpriseDomains` (:38) is
  `const activeEnterpriseDomains = activeDomains`. A repo-wide search finds only
  the definition and documentation/report mentions; no live source caller.
  `lat.md/state-model.md#Active domains` says it exists for older callers.
- **Impact:** a published helper with no live caller, which the prompt's §4
  explicitly treats as a defect.
- **Exact fix:** delete the alias and update the doc, or route at least one
  live consumer (e.g. `observe.ts:4367`) through it so it is exercised.

### F9 — No committed per-domain coverage artifact or active-domain manifest record

- **Evidence (file/symbol + live caller chain):**
  `src/farmbench/engine/active-domains.ts#activeDomains` (:11–35) is re-derived
  on demand; nothing in `src/farmbench/persistence/run-manifest.ts` or the
  snapshot path persists the active-domain set, and no committed script/table
  asserts `(domain, validator, opportunity, night effect)`. No probe was run
  this audit (operator constraint), so this is a static-absence finding.
- **Impact:** coverage is checkable in principle but not checked; the prior
  report's "a fixed-seed probe can observe each domain" remains unproven.
- **Exact fix:** add a fixed-seed driver using `createRun`/`invokeTool` that
  activates all eight domains and publishes the coverage table, failing on an
  unexplained empty cell; add `activeDomains` to the run manifest.

---

## Resolved since prior audit

The prior report in this folder is a historical lead; each item below was
re-derived from current source.

- **Prior F1 (partly resolved): "domainCapabilityMap has no aquaculture row".**
  Current `src/farmbench/engine/active-domains.ts#domainCapabilityMap` **does**
  have an aquaculture row (:87–96) with `enabled`/`present`/`note`. The residual
  problem is now only `farm`/`bees` and the evidence-free `present` fallback,
  recorded as **F5** above.
- **Prior F3 (refined): "no rule kinds for apiary, aquaculture, manure or
  machinery/field work".** Current source has `auto_scraper`
  (`automation-profiles.ts:84–94`, `applyAutomationEffect` :1016–1017) for manure
  and `irrigation_controller` / `grain_dryer_controller` / `egg_collector` for
  field/storage/poultry, all reachable through `runNightAutomations`. The real
  remaining automation gap is apiary/bees and aquaculture, and it is capital-
  and rule-binding-gated for manure/machinery — recorded as **F2**.
- **Prior F2 (unchanged): manure has no profit lever** — confirmed, now ranked
  **High (F1)** because it is the only wholly empty opportunity cell.
- **Prior F4 (unchanged): eight-item observation cap** — confirmed, with the
  additional finding that `preserveDecisionSections` has no live caller
  (**F7**).
- **Prior F5 (unchanged): no per-domain coverage artifact** — confirmed as
  **F9**.
- Newly found this run (not in the prior report): the tautological
  `assertDomainCapabilities` gate (**F4**), the missing agent-visible Night
  execution log (**F3**), relevance/activation duplication (**F6**) and the
  dead `activeEnterpriseDomains` alias (**F8**).

## Verified working (not findings)

- `activeDomains` covers all eight real domains with concrete state predicates
  and has live callers in the dispatcher, registry, observation and facade
  (`active-domains.ts:11–35`; `dispatcher.ts:15, 1266`; `registry.ts:1067`;
  `observe.ts:4367`; `facade.ts:220, 280, 334, 384`).
- `assertStateInvariants` is a single hub with live callers at every settlement
  boundary (`tick.ts:117`, `dispatcher.ts:1620`, `scheduler/index.ts:1578`,
  `snapshot-storage.ts:354`), and each of the eight domains has a delegate that
  returns early only when its optional seam is absent (stage 3).
- `visibleProfitOpportunities` is recomputed from current state on every call —
  never frozen at session creation — and its two coverage guards self-invoke at
  module load (`profit-opportunities.ts:504, 1033`).
- `runNightAutomations` is Night-only (`scheduler/index.ts:2307–2314`) and its
  asset effects are real state mutations with once-per-asset wear and posted
  ledger costs (`automation.ts:257–260, 271–314`; `automation-effects.ts:1010–1023`).
- `get_profit_levers` and `get_automation_status` are registered, provider-
  visible tools (`registry/profit-levers.ts:17`; `registry/operations.ts:878`;
  `registry.ts#providerVisibleTools` :968–969).
