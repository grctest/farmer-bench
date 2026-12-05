# 15 Verification (source-only; nothing executed)
No bash/tests/lat check/providers. Seed 1 frame, single ruleset, default opening, 365 d in every stage file.

## Symbol/caller map verified by grep+read
- Fixed system set: `createStandardSystems` systems.ts:155, `standardSystemNames` :134 (aquaculture unconditional :144/188; livestock/apiary catalog-conditional :182-187), `CANONICAL_SYSTEM_ORDER` tick.ts:33, `runTick` set-assert tick.ts:94-96 + invariant assert :116-118, `createSession` dispatcher (prompt-cited; session assembly Not line-read).
- Activation: `activeDomains` active-domains.ts:11, `domainCapabilityMap` :49, `assertDomainCapabilities` :110, `hasDomain` :6; `availableToolsForState` registry.ts:745, `LIVESTOCK_ONLY_TOOLS` :732.
- Plan: `recordFarmPlan` farm-plan.ts:94, `farmPlanVariance` :172, `latestFarmPlan` :204; tools farm-plan.ts:22/64.
- Opportunities: `visibleProfitOpportunities` profit-opportunities.ts:924; tool profit-levers.ts:21.
- Scheduler/carry-over: `setResumeConditions` carry-over.ts:207, `autoResumeDecision` :640 (read :640-749) with live callers scheduler/index.ts:1581/1685; tools scheduler.ts:369/483/1140/1214/1276.
- Capacity pivots (registration grep-verified): `create_lease` leases.ts:344, `buy_land` :708, `hire_worker` labor.ts:313, `fire_worker` :1054, `advance_one_day` :888, `buy_machine` machinery.ts:820, `sell_machine` :1445, `terminate_crop` field-work.ts:554, `terminate_land_enterprise` land-enterprises.ts:67, `retire_enterprise` diversification.ts:645 (livestock branch :665-676 read; apiary :678-698; energy :699-772).
- `droughtActiveForState` events.ts:474 live callers care.ts:641, agronomy.ts:1173, livestock.ts:371, observe-views.ts:2662.

## Not verifiable in this audit
Dispatcher idempotency keys (`invokeTool` line-level), `resolveRunConfig`/`buildOpeningState` opening economics, exact NAV bucket composition in scoring.ts/nav.ts, lease parcel materialization lines, runtime behaviour of any pivot. No claim made on those.
