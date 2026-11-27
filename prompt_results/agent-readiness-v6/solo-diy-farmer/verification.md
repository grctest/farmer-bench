# Verification — solo do-it-yourself farmer

## Probes executed

None. No fixed-seed dispatcher probe, `bun test`, full check chain or live model provider was run (no explicit operator authorization). Runtime behavior is **not re-probed**. Horizon/round-limit statements are **source-verified arithmetic** from `engine/clock.ts` and `runner/phase-controller.ts`, not runtime observations.

## Evidence classes

| Label | Use in this pack |
|---|---|
| source-verified | Current `src/` symbols and readable non-test `lat.md/` docs |
| committed-artifact | Scripted driver and published reference (`runner/scripted.ts`, `README.md:3–5`) |
| runtime-probed | Nothing |
| historical | Prior audit notes used only as leads |

## Symbol checks (source-verified present)

`PHASE_WINDOWS` (`engine/clock.ts:20`), `parseSleepRequest` (`runner/phase-controller.ts:53`), `MAX_END_DAY_TRANSITIONS` (`:26`), `invokeToolCore` (`runner/dispatcher.ts`, referenced at `:1319,:1519`), `clockToolEntries` (`tools/registry/clock.ts`), `laborToolEntries` (`tools/registry/labor.ts`), `advanceOwnerWellbeing` (`engine/wellbeing-system.ts:71`), `ownerInjuryProbability`/`isOwnerUnavailable`/`ownerStatusPayload`/`OWNER_RECOVERY_DAYS` (same file), `OWNER_CAPABILITY_TOOLS`/`appendOwnerExposure`/`consumeOwnerExposure` (`engine/owner-exposure.ts:137`), `capacityResourcesForState` (`engine/scheduler/capacity.ts:194`), `ownerHoursForState` (`:370`), `schedulableCrewSlots` (`:483`), `autoResumeDecision` (`engine/scheduler/carry-over.ts:502`), `applyResumeCancel` (`:600`), `runScheduler` (`engine/scheduler/index.ts:599`), `availableToolsForState` (`tools/registry.ts`), `buildObservation` (`engine/observe.ts:2280`), `visibleProfitOpportunities` (`engine/profit-opportunities.ts:771`), `postLedgerEntry` (`engine/ledger.ts:141`), `assertStateInvariants` (`engine/state/invariants.ts:104`), `scoreFarmRun` (`engine/scoring.ts:968`), `runScriptedFarmYears` (`runner/scripted.ts`).

Live callers confirmed: `autoResumeDecision` from `runScheduler` and scheduler tools; `advanceOwnerWellbeing` from `labor-system.ts`; `parseSleepRequest`/`MAX_END_DAY_TRANSITIONS` from `dispatcher.ts` and `phase-advance.ts`; `runNightAutomations` from `runScheduler` Night branch.

No stale or absent cited symbol was found. `rest_until_fit` is registered as a tool but its transition is dispatcher-owned (recorded in stage 4, not a stale symbol).

## Filesystem limitation

`lat.md/navigation.md` returned `Input/output error` and was not used. A stable research mirror of `src/farmbench` was used for reads; heavily cited originals matched workspace sizes. Citations use workspace paths.

## Design-doc coverage

Read every readable non-test Markdown file directly under `lat.md/`, focusing on `machinery-labor.md`, `scheduler.md`, `simulation.md`, `runner-internals.md`, `community-welfare.md`, `tools.md`, `tool-domains.md`, `tool-catalog.md`, `tool-plumbing.md`, `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, plus root `README.md` and `CHANGELOG.md`. `plans/`, `deferred/`, tests and cache were excluded.

## Non-modification

No source, test, catalog, configuration, golden/reference or `lat.md/` file was modified. Deliverables exist only in `prompt_results/agent-readiness-v6/solo-diy-farmer/`.
