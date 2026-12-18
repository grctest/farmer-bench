# Verification

**Audit header:** seed `1` (designated) · ruleset `realism_v1` · opening `standard` · horizon 365 days / 1,460 ticks · persona: dairy + greenhouse + apiary · source-only, runtime **not re-probed**.

## What was done

1. Read all non-test Markdown directly under `lat.md/` (excluding `lat.md/tests/**` and
   `lat.md/.cache/**`) plus root `README.md` and `CHANGELOG.md`; focused on `scheduler.md`,
   `machinery-labor.md`, `enterprise-economics.md#Ancillary income`, `state-seams.md` and
   `scoring.md`, with `tool-catalog.md`/`tool-plumbing.md`/`tools.md` as the implementation map.
   `plans/` and `deferred/` were not used for current status.
2. Re-derived reality from current source: `TOOL_REGISTRY` and `providerVisibleTools`/
   `exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` →
   `invokeToolCore` → handler → engine mutation → scheduler/Night → observation → ledger/scoring →
   invariants. Searched for callers of every named helper.
3. Traced the five section-3 stages and recorded an evidence matrix for each. Classified every
   material claim as source-verified, committed-artifact, historical or runtime-probed.

## What was explicitly not done

- **No tests or test commands** (`bun test`, full check chain, CI) - operator prohibition.
- **No live model provider / LLM API** call.
- **No fixed-seed dispatcher probe** - not authorized; all runtime-behaviour rows are marked
  **not re-probed**. Source arithmetic is not treated as proof that a dispatcher path succeeds.
- **No modifications** to source, tests, catalogs, config, `lat.md/` or any file outside the
  report folder. Only the eight markdown files in
  `prompt_results/agent-readiness-v6/three-enterprise-shared-capacity-farmer/` were written.

## Verification matrix (current source)

| Claim checked | Method | Result | Evidence class |
| --- | --- | --- | --- |
| Tool registry has one entry per tool; aliases/admission consistent | read `tools/registry.ts#TOOL_REGISTRY`:844-905, `#TOOL_BY_NAME`:908-917 (throws on duplicate), `#providerVisibleTools`:968-970, `#isAgentAdmitted`:962-964, `#exportToolSchemas`:1157-1218 | Pass | source-verified |
| Availability predicate gates phase/domain without hidden state | read `#availableToolsForState`:1054-1088; `dispatcher.ts#invokeToolCore`:1084-1653 (phase 1178, prerequisite 1264, session list 1297, validation 1346-1381, handler 1556, invariants 1620-1625) | Pass | source-verified |
| Capacity is one shared pool, not three independent ones | read `capacity.ts#capacityResourcesForState`:343-408 - single `CapacityResources`, no enterprise argument or grouping; crew 389, machines 391-394, trucks 398 | Pass | source-verified |
| Arbitration deterministic and enterprise-aware in ordering | read `work-orders.ts#compareWorkOrderUrgency`:1541-1557 and `#sortWorkOrders`:1559-1603 (enterprise round-robin 1575-1601); `#selectNextQueuedOrder`:1731-1753 (starvation 40 ticks) | Pass | source-verified |
| Losers queue with an actionable resume path | read `#queueWorkOrder`:786-804, `#resumeWorkOrder`:837-862, `carry-over.ts#autoResumeDecision`, `index.ts#resumeWeatherPausedOrders`:1695-1972, `#applyResumeDecisionPlan`:2212-2269, `schedulerToolEntries` resume tools 1176/1250/1312/1481 | Pass | source-verified |
| Scheduler and Night systems actually run | read `index.ts#createSchedulerSystem`:2282-2711 (Night 2341-2523, dispatch 2528-2536), `systems.ts:161,193`, `tick.ts#runTick`:83-120 | Pass (source); runtime **not re-probed** | source-verified |
| Daylight/phase gates apply across enterprises | read `capacity.ts#phaseCapacity`:462-500 / daylight 483-490; `work-windows.ts#workWindowGateForOrder`:340-354; `index.ts:598-610,1821-1826,1923-1928` - one global clock/lights, no enterprise dimension | Pass | source-verified |
| `dailyLaborCycle` has a live caller and one shared labour pool | read `labor-system.ts#dailyLaborCycle`:164-196, call 771-777, `#runNightDomainPasses`:520-559, hours aggregated 585-622 | Pass | source-verified |
| Every asset counted once; land-enterprise double count removed | read `scoring.ts#computeNav`:1032-1038, `#assembleNav`:949-971 (land memo 947-948 excluded from totals), `#navAssetTotalCents`:1379-1402, `#reconcileNavBreakdown`:1424-1447 | Pass | source-verified |
| Shared-asset costs have an enterprise dimension | read `ledger.ts#LedgerEntry`:25-29 (only accountId/direction/amountCents), `power-system.ts:378-391`, `infrastructure-assets.ts:683-716`, `diversified-enterprises.ts:1335-1346`; grep `enterpriseId` has no ledger/cost/NAV hits | **Fail** - F105-01/TESC-01 confirmed | source-verified + historical ID |
| Three first-class activated enterprises with own tick set/NAV bucket | read `active-domains.ts#activeDomains`:11-35 (no dairy/greenhouse), `tick.ts#CANONICAL_SYSTEM_ORDER`:26-43, `systems.ts#standardSystemNames`:131-149, `scoring.ts#NavBreakdown`:63-109; apiary tools ungated (`apiary.ts:46`, `bees.ts:23-48`) | **Fail** - TESC-03 | source-verified |
| `DEFAULT_CAPACITY_RESOURCES.crew` is used | read `capacity.ts:81-85` vs derivation 389; every caller passes a `FarmState`, so crew is always `1 + employed` | **Fail** - TESC-02 | source-verified + historical ID |
| Shared ancillary caps live | read `ancillary-income.ts#phaseAncillaryCapCents`:41-47, `#cappedAncillaryIncomeCents`:67-75, `#seasonAncillaryRemainingCents`:32-37, `#ancillaryDominanceGuard`:183-193 | Pass (resolved item) | source-verified |
| Intent claims from design docs | `lat.md/scheduler.md:49,174,61-63`, `lat.md/machinery-labor.md:41-49`, `lat.md/enterprise-economics.md:9-17`, `lat.md/scoring.md:13,25-43`, `lat.md/state-seams.md:5-19`, `lat.md/state-model.md#Active domains`:41-45 | Recorded as intent, not proof of runtime | committed-artifact |
| Reference-year profitability | `lat.md/scoring.md#NAV and counterfactual evidence`:101 - all three published attempts `profitable: false` | Not assumed; no run executed | committed-artifact |

## What remains unverified

- **All runtime behaviour.** No dispatcher probe was executed, so none of the "Executed" gates
  can be marked runtime-verified; handler-to-NAV paths are source-wired but not observed.
- **Economic viability of the persona.** No fixed-seed 365-day run, so no claim of profitability
  or of reaching terminal state without harness faults. The committed artifact is unprofitable on
  all published seeds (committed-artifact), which only forbids assuming profitability.
- **Second-cycle / repeatability at runtime.** No replay was executed; idempotency is inferred
  from once-key guards (`postOnceKeyedLedgerEntry`, zone-commit bit, pollination/enrollment keys).
- **End-to-end per-enterprise P&L** cannot be verified because the feature does not exist
  (TESC-01/TESC-03); a probe would return farm-level figures only.
- **Doc/source sync for the fixed items** is a maintainer action outside this audit; in
  particular `lat.md/scheduler.md:49,174` still describes `crew: 2` as a floor.

## Scope guardrails observed

Farmer home life and post-death succession planning were not audited. Hired labour/contractors
were treated only as capacity inputs (`contractor-capacity.ts`, `hire_contractor` external-labour
gate), not as management simulations. Unrelated tech trees were not audited except where this
strategy directly depends on them (power, cooler, fleet, ancillary caps).
