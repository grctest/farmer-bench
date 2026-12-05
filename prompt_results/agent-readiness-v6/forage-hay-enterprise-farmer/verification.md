# Verification — forage-and-hay enterprise farmer (manual, source-only)

## Constraints honored

No bash/shell; no tests/lint/typecheck/`lat check`/scripts/providers; runtime **not** re-probed. Writes confined to `prompt_results/agent-readiness-v6/forage-hay-enterprise-farmer/` (one stage file was initially written to a mistyped sibling folder `forage-hay-enterrier/`; it was overwritten with a pointer to the authoritative copy in the correct folder — no other files were touched, and no delete operation was available under the no-shell constraint).

## Run identity (planned, not executed)

Seed 1 · single-ruleset baseline · default opening farm state · 365-day horizon, carried in every stage header/matrix.

## Docs read

Root `README.md` + `CHANGELOG.md` in full. Direct `lat.md/*.md` inventoried by glob; the prompt-named `agent-readiness.md` / `remediation-state.md` / `code-quality-improvements.md` / `navigation.md` do not exist as direct files in this checkout (same drift as the 22 audit). Read in full or targeted sections: `lat.md/crops.md` (Forage enterprise, both paragraphs), `lat.md/crop-operations.md` (headings + Hauling/storage), `lat.md/livestock-systems.md` (Forage test turnaround heading located), `lat.md/scheduler.md` (Work orders, Scheduling loop), `lat.md/simulation.md` (Phase clock, Tick ordering), `lat.md/state-seams.md` (Field and records), `lat.md/tool-plumbing.md` (head + Work-order variants), `lat.md/marketing-channels.md` (grep-targeted sale lines), `lat.md/tool-catalog.md` (headings). `plans/` and `deferred/` not read, per prompt.

## Trace path executed

`TOOL_REGISTRY` (duplicate-name assertion, registry.ts:641) → `forageToolEntries` single `manage_forage` entry → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` (no `REQUIRED_TOOL_ARGS`/`CONDITIONAL_REQUIRED_TOOL_ARGS` entry for `manage_forage` or `sell_forage` was found in registry.ts — actions are validated in-handler; recorded in Stage 1/6 rather than as a finding because handlers reject unknown actions/operations explicitly) → `invokeTool` (dispatcher.ts:967) → `createOperationWorkOrder` → scheduler (`runScheduler`, completion loop scheduler/index.ts:2311–2436 incl. bale-block requeue/reversal) → `applyForageWorkOrderCompletion` → Night (`labor-system.ts#runNightDomainPasses` line 833 ← labor tick `isNight` branch line 1424) → observation (`observe-views.ts` forageAlerts spread line 3401) → ledger (`postLedgerEntry` via forage `pay`, combustion posting, closure posting) → NAV (`scoring.ts#collectRawSums` inventory bucket; grep-confirmed no forage-specific bucket in scoring.ts) → invariants (`invariants.ts:187` calls `assertForageState`, invariants-extra.ts:1449).

## Symbols verified to exist

`registry-work-order-forage.ts#forageToolEntries`, `registry.ts#TOOL_REGISTRY`, `input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` (consumed via fallback machinery; minified JSON body not line-read), `dispatcher.ts#invokeTool`, `forage.ts#FORAGE_CROPS/#applyForageWorkOrderCompletion/#advanceForageNight/#setForageBudget/#forageCoverDays/#testForageLot/#forageCutBlockReason/#forageAlerts/#forageBudgetClosure`, `forage-constants.ts#FORAGE_STORAGE/#FORAGE_STORAGE_CAPACITY_KG/#FORAGE_TEST_TURNAROUND_DAYS` (prompt §4 lists `FORAGE_STORAGE` under `forage.ts`; current owner is forage-constants.ts with re-export at forage.ts:146–151 — symbol resolves, ownership moved), `crop-operations.ts#applyFieldOperationCompletion`, `scheduler/index.ts#runScheduler`, `labor-system.ts#runNightDomainPasses` (file-local), `livestock-nutrition.ts#dailyForageAllowanceKgPerHead/#topUpWinterReserve/#dailyWinterStoredForageRationKgPerHead`, `registry/markets.ts#marketsToolEntries` (`sell_forage` order 51.9), `markets.ts#sellSpotLot/#spotQuoteForLot`, `storage-logistics.ts#consumeInventoryQuantity`, `lender.ts#lienSaleGuard` (via grep in sell_forage handler imports), `state/invariants-extra.ts#assertForageState`, `state/types.ts#ExtendedSystemsState` (forage seam; shape read via `forageFor`/`withForage` usage rather than the type file line-by-line), `state/invariants.ts#assertStateInvariants`, `observe.ts#buildObservation`, `observe-alerts.ts#domainObservationAlerts` (named in prompt; forage alerts actually flow through `observe-views.ts#forageAlerts` spread — both exist, the views tail is the live caller), `scoring.ts#scoreFarmRun`, `state/nav.ts#detailedNavSync`. No prompt-named symbol was wholly missing.

Live-caller checks: `advanceForageNight` ← labor Night pass only (grep: definition + that caller); `forageAlerts` ← observe-views; `topUpWinterReserve` ← livestock tick (grep-verified call sites in livestock-tick.ts); `sellSpotLot` forage sync ← markets.ts:943–968; `forageBaleBlockedNotice`/`isForageBaleBlockedResult` ← scheduler loop.

## Prior-lead disposition

- F23-01 (historical High): provenance-lot half **resolved** (persisted crop wins, mismatch ignored+reported); non-provenance residual remains → F23-01 (Low) in findings.
- "Resolved since audit: none" (historical): not adopted; re-derived.

## Limitations

1. No runtime execution — curing/spoilage/RFV outcomes are arithmetic over read source (e.g. F23-02's floor is exact integer arithmetic from the published rate, an impossibility-style proof, not a probed run).
2. `get_weather_forecast`/`get_profit_levers` verified for registration/existence and read-only character, not line-by-line handler bodies; no finding rests on them.
3. `sell_forage`'s `forageLotSaleBlockReason` and `lotConsumptionBlock` internals were read at call-site contract level (wet-bale/hold gates return enabling tools), not re-derived line-by-line.
4. Economic viability left Not established (no persona run).
