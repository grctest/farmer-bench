# Findings and fixes — domain activation vs. tick-system set

**Verdict: WORKING WITH MATERIAL GAPS.** The narrow lens holds — activating an
enterprise grows the state-derived domain set while the tick-system set is
assembled from catalog options and asserted identically on every tick — but the
capability "gate" documented as enforcement is cosmetic, and several
observability/coverage seams are incomplete.

**Evidence:** source-verified only. Every finding cites a `file#symbol` pair with
its live-caller chain. **No runtime behavior was re-probed**: the fixed-seed
`--seed 1` dispatcher probe offered by the prompt was deliberately skipped, no
tests were run, and no live model/LLM API was invoked (operator constraints).

## Severity summary

| Severity | Count | IDs |
|---|---|---|
| High | 1 | F1 |
| Medium | 4 | F2, F3, F4, F5 |
| Low | 3 | F6, F7, F8 |

---

## High

### F1 — `assertDomainCapabilities` is tautological: the capability gate cannot fail

- **Evidence (source-verified):** `src/farmbench/engine/active-domains.ts#domainCapabilityMap`
  (49-107) and `#assertDomainCapabilities` (155-163). The gate throws only when
  `capability.enabled && !capability.present`. For **every** row, `enabled` is
  either a stricter condition than `present` or the *same expression*:
  - livestock/apiary/machinery/storage: `enabled = <array>.length > 0`,
    `present = Array.isArray(<array>)` → non-empty implies array;
  - manure/aquaculture/extendedSystems: `enabled` and `present` are the identical
    expression.
  Therefore `enabled && !present` is unsatisfiable on any state that passed
  `assertStateInvariants`.
- **Live caller chain:** `src/farmbench/engine/facade.ts#createRun` (facade.ts:220),
  `#restoreRun` (280), `#endPhase` (334, inside `if (validate)` = Night close or
  `FARMBENCH_VALIDATE=always`), `#applyFieldZones` (384); plus
  `src/farmbench/engine/observe-alerts.ts#enterpriseAlerts` (1844-1851) which uses
  the same dead `!enabled || present` skip, so its `domain:<name>` high-severity
  alert never fires.
- **Doc contradicted:** `lat.md/state-model#State model#Active domains`
  ("assertDomainCapabilities fails if a dependent system runs without its
  domain"; "guard that keeps a tool from operating on an enterprise whose state
  seam was never populated"); `lat.md/architecture#Architecture#Run
  lifecycle#Run creation and phase ticking` ("domain-capability checks").
- **Impact:** the published enforcement helper has four live callers and zero
  enforcement effect. A misconfigured or half-populated active domain passes
  run creation, Night close, restore and zone commit silently, and the agent is
  never warned. This is the exact "advisory-only seam" flagged in prompt §4.
- **Exact fix:** make `present` a *structurally stricter* check than `enabled`,
  and source `enabled` from an independent claim rather than the same state
  expression. Concretely, in `active-domains.ts#domainCapabilityMap`:
  - add `bees` and `farm` rows (see F2);
  - for `apiary`/`bees` require a queenright colony record with valid placement
    and a positive `valueCents` (not merely `Array.isArray(state.apiary)`);
  - for `machinery` require at least one *delivered, serviceable* machine
    (`machineDelivered` from `engine/machinery.ts`) rather than array existence;
  - for `manure`/`aquaculture` require the MMP/pond to carry its mandatory fields
    (filing year/day, pond capacity/water source), not just the stamp/count.
  Prefer introducing an explicit `domainClaims` seam written by the activation
  handlers (so `enabled` is an independent assertion) and have the gate compare
  claims to state presence. Add a unit case that constructs a deliberately
  misconfigured active domain and asserts `assertDomainCapabilities` throws and
  `enterpriseAlerts` emits the `domain:<name>` alert.
  Alternative if the advisory semantics are intended: rename/demote the helper,
  remove it from the four enforcement call sites, and stop claiming a gate in
  `lat.md/state-model#Active domains`.

---

## Medium

### F2 — Capability map omits two active domains (`farm`, `bees`)

- **Evidence:** `active-domains.ts#activeDomains` (11-35) can return `farm` and
  `bees`, but `domainCapabilityMap` (49-107) has no row for either.
  `enterpriseCapabilityReport` (123-152) compensates with notes ("base
  enterprise, always active"; "hive work is served by the apiary domain"), but
  `assertDomainCapabilities` (155-163) and `enterpriseAlerts`
  (observe-alerts.ts:1844) iterate only the map.
- **Live caller chain:** same four facade callers as F1 plus the alert loop.
- **Impact:** `bees` can be reported active with no independent validation; any
  future bees-specific seam would be unchecked. `farm` is unvalidated (low
  practical risk because it is unconditional).
- **Fix:** add explicit rows for `bees` (enabled from `has('bees')`, present from
  a configured apiary seam) and `farm` (enabled/present from core fields), so
  the gate and alert loop cover all eight domains; assert in code that
  `new Set(activeDomains(state))` is a subset of the capability-map domain set.

### F3 — No capability validation at the live activation mutation boundary

- **Evidence:** `src/farmbench/runner/dispatcher.ts#invokeToolCore` commit path
  (1608-1640) validates `assertStateInvariants(nextState)` (1620) and
  `assertNoCatalogReferences` (1625) but never calls
  `assertDomainCapabilities`. Activation tools commit through this path:
  `buy_livestock` → `registry-livestock-sales.ts#buyLivestock` (2353-2373),
  `manage_bees` → `registry-livestock-bees.ts#manageBees` (338-352),
  `buy_machine` → `engine/equipment-acquisition.ts#buyMachine` (60-74).
- **Doc expectation:** prompt §3.3 ("does activation actually validate the new
  domain's capabilities at a live mutation boundary?").
- **Impact:** a mid-season activation is advertised active on the very next
  observation without the documented gate ever running on that state. Currently
  masked because F1 makes the gate a no-op.
- **Fix:** after the invariant/reference checks in `invokeToolCore`, call
  `assertDomainCapabilities(nextState)` for non-read-only results that changed a
  domain-producing seam (`livestock`, `apiary`, `machinery.machines`,
  `structures`, MMP, `aquaculture.ponds`), mapping a throw to the existing
  `VALIDATION_ERROR`/`INVARIANT_VIOLATION` envelope (dispatcher.ts:1626-1639).
  Apply F1's stricter `present` definitions first, or this call remains inert.

### F4 — Observation fallback derives the "systems" list from domain presence

- **Evidence:** `src/farmbench/engine/observe.ts#observedSystemNames` (3739-3747)
  builds options from `state.livestock.length`, `state.apiary.length` and
  `state.supplyShocks`, then `standardSystemNames(options)`; `buildObservation`
  uses it whenever `options.systemNames` is absent (observe.ts:4369).
  Agent/dispatcher paths always pass the fixed list
  (`dispatcher.ts:1545`, `providers/prompt.ts:531`,
  `tools/registry/observe.ts:343-345`), but direct/operator paths call
  `buildObservation(state)` with no options: `runner/play.ts:176`,
  `src/_elysia/app/src/sessions/observation.ts:5475`,
  `src/_elysia/app/src/routes/runs.ts:583`, `validity/performance.ts:176`.
- **Impact:** on those surfaces the agent/operator can observe the tick-system
  set *shrink or grow* when a domain deactivates/activates (e.g., selling the
  last herd drops `livestock` from the displayed list), directly contradicting
  the fixed-set guarantee the prompt audits.
- **Fix:** pass the run's canonical `expectedSystems` to `buildObservation` on
  every path (add a required `systemNames` option for play/dashboard/routes), or
  change `observedSystemNames` to return the canonical system set for the run's
  fixed catalog options rather than deriving it from state. Add a check that the
  reported `systems` equals `standardSystemNames(sessionExpectedOptions)` in
  every observation path.

### F5 — `assertSameSystemSet` checks self-consistency, not domain→system coverage

- **Evidence:** `src/farmbench/engine/facade.ts#endPhase` builds `defaultOptions`
  (304-314) and passes the same object to `createStandardSystems(defaultOptions)`
  (319) and `standardSystemNames(defaultOptions)` (326-328); `assertSameSystemSet`
  (`tick.ts:127-141`) compares those names. `dispatcher.ts#createSession` does the
  same (435-467). `standardSystemNames` gates `livestock`/`apiary`/`events` on
  *catalog option presence* (`systems.ts:131-149`), never on active domains.
- **Live caller chain:** `facade.ts#endPhase` → `runTick` (340) →
  `assertSameSystemSet` (tick.ts:91); `phase-advance.ts:116` → `endPhase` with
  session systems/expected.
- **Impact:** a catalog missing `apiary`/`animals`/`events` would produce a farm
  with an active enterprise but no corresponding tick system, and the assertion
  would still pass — a silent comparability break. The shipped
  `LoadedCatalogBundle` declares those three required
  (`catalog/loader.ts:94-103`), so this is a latent risk, not an active break.
- **Fix:** add an independent startup gate, e.g.
  `assertDomainSystemCoverage(state, expectedSystems)` in `createRun` and
  `createSession`, requiring that for each active domain with a tick system
  (`livestock`, `apiary`) the corresponding name is in `standardSystemNames`;
  or make `standardSystemNames` include the shipped system slots unconditionally
  and treat option-gated slots as explicit, separately asserted exceptions.
  Keep the option-gated catalog hooks, but never let a state-active domain be
  omitted from the asserted set.

---

## Low

### F6 — No persisted record of domain activation

- **Evidence:** `active-domains.ts#activeDomains` (11-35) is pure over state; no
  notice/seam records the transition. `enterpriseAlerts` (observe-alerts.ts:1841)
  is the only domain-event emitter and is dead (F1). Replay `FrameDiff`
  (`runner/replay-cursor.ts`) can only infer transitions by diffing snapshots.
- **Impact:** activation history is reconstructable only offline; an agent cannot
  cite a first-class "domain became active at tick T" artifact.
- **Fix:** emit a once-keyed `DOMAIN_ACTIVATED` notice from the three activation
  handlers (or compare domain sets in `endPhase` and emit one), keyed by
  `yearIndex:day` and domain id, so the tick/replay timeline carries the event.
  Do not store a second domain set.

### F7 — No "establish bees" orientation lever; opening domains already include livestock/machinery/storage

- **Evidence:** `profit-opportunities.ts#PROFIT_OPPORTUNITIES` has `bootstrap_herd`
  (`tool: 'buy_livestock'`, 227-231) and `bootstrap_machine`
  (`tool: 'buy_machine'`, 245-249), but no `bootstrap_bees`; the only bee lever
  (`bees`, 148-153) is gated on `state.apiary.length > 0` in
  `opportunityAvailable` (561-562). Separately, `scenario.ts` opening state
  activates `livestock` (223-237, 789), `machinery` (587, 784) and `storage`
  (785), so buying a herd or machine does not grow `domains`; only
  apiary/bees (and MMP/aquaculture) do from a standard opening.
- **Impact:** the persona's "buy a herd then watch domains grow" comparison is
  misleading; establishing bees is discoverable only from the raw tool list or
  rejection hints (`registry-livestock-sales.ts:1828-1836`).
- **Fix:** add a `bootstrap_bees` opportunity with `tool: 'manage_bees'` and a
  label/`enablingTool` naming `action: establish`, gated on cash; document in
  observation/README that the canonical opening already activates
  `livestock`, `machinery`, `storage`.

### F8 — Capability/domain rows carry no enabling-tool mapping

- **Evidence:** `active-domains.ts#activeDomains` returns `readonly string[]` and
  `#domainCapabilityMap` rows are `{ domain, enabled, present, note }`
  (40-47); `observe.ts#buildObservation` publishes them directly (4367-4368).
  `enablingTool` hints exist on profit-opportunity rows
  (`profit-opportunities.ts#ProfitOpportunity`) and on alerts
  (`observe-alerts.ts#noticeEnablingTool`), not on capability rows.
- **Impact:** the agent sees *which* domains are active but not *which tool*
  activates an inactive one from the capability view.
- **Fix:** add an optional `activationTool`/`enablingTool` to `DomainCapability`
  and populate it (e.g. `livestock → buy_livestock`, `apiary/bees → manage_bees
  action=establish`, `machinery → buy_machine`, `manure → file_mmp`,
  `aquaculture → build pond tool`), routing it through
  `engine/enabling-tool-integrity.ts#validateRegisteredToolReference` so hints
  never point at phantom tools.

---

## Verified working (not findings)

- `activeDomains` is pure state derivation with no config flag
  (`active-domains.ts#activeDomains`, 11-35); `activeEnterpriseDomains` is a true
  alias and `hasDomain` delegates to it (6-8, 38).
- `createStandardSystems` / `standardSystemNames` never read domain state and
  produce the same ordered set irrespective of activations
  (`systems.ts:131-149, 152-220`; `catalogSystemOptions` at 75-114 draws only
  from the catalog).
- `runTick` rejects unknown/duplicate/out-of-order systems
  (`tick.ts#validateSystemOrder`, 143-163) and `assertSameSystemSet` is invoked
  on every facade tick and dispatcher phase advance (`facade.ts:340`,
  `phase-advance.ts:116`, `tick.ts:91`).
- Activation handlers perform real, settled state mutations
  (`registry-livestock-sales.ts:2353-2373`, `registry-livestock-bees.ts:338-352`,
  `equipment-acquisition.ts:60-74`), committed by `dispatcher.ts:1618-1641`.
- Agent-visible `systems` is fixed in the dispatcher/provider path
  (`dispatcher.ts:1545`, `providers/prompt.ts:531`).
- Deterministic, comparable, single-ruleset season
  (`run-config.ts#resolveRunConfig`, `core/rng.ts#uniform`,
  `core/canonical.ts#canonicalHash`, `engine/scoring.ts#SCORING_POLICY_HASH`).

## Prior-audit status ("Resolved since prior audit")

The prior report in this folder was treated as a historical lead. Its five
findings were re-derived against current source; **none were resolved**:

| Prior ID | Prior claim | Current status |
|---|---|---|
| F1 (High) | `bees`/`farm` have no capability row | **Still present** → this report F2. Additionally escalated: the whole gate is tautological → this report F1. |
| F2 (Med) | Expected set derived from same options it checks | **Still present** → this report F5 (facade.ts:304-328, dispatcher.ts:435-467 unchanged). |
| F3 (Med) | No persisted domain-activation record | **Still present** → this report F6 (`activeDomains` still pure). |
| F4 (Med) | Capability check cadence only on validate | **Still present** and sharpened: call sites unchanged (facade.ts:220/280/334/384) *and* absent from tool-commit → this report F3. |
| F5 (Low) | No enabling-tool mapping on domain rows | **Still present** → this report F8. |

New this audit: F1 (tautological gate + dead alert), F4 (state-derived fallback
system list), F7 (orientation/opening-state nuance). No prior finding was fixed
in this checkout.
