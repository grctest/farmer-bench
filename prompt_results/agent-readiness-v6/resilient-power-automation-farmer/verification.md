# Verification — resilient-power and automation farmer (v6, source-only re-audit)

**Evidence metadata:** seed `'farmbench'` · rulesetId `'realism_v1'` · opening scenario `buildStartingState` / `farm-year-1y` · horizon 365 days (1,460 ticks) · **all claims source-verified**; no `runtime-probed` claim; no fixed-seed public-dispatcher probe was run.

## Method and constraints honoured

1. Read the focused design docs first: `lat.md/land-water.md` (Farm utilities, Water rights, irrigation hazards, Water operations), `lat.md/scheduler.md` (Work orders, Carry-over and resume, Standing night automations, Capital automation), `lat.md/machinery-labor.md`, `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/lat.md`, `lat.md/provenance-integrity.md`, plus root `README.md` and `CHANGELOG.md`. Every non-test `lat.md/*.md` was searched for power/automation statements. `plans/` and `deferred/` were not read.
2. Re-derived current findings from `src/farmbench` before consulting prior material. The only prior report consulted was the sibling `prompt_results/agent-readiness-v6/metered-export-outage-lien-farmer/` — after current findings were formed, and only as a historical lead (its MEX-01 matches RPA-02).
3. No `bun test`, check chain, CI, live model/provider, or fixed-seed dispatcher probe was run, per explicit operator constraint. Runtime behavior was not re-probed. No source, test, catalog, config or `lat.md/` file was modified.
4. Traced the public surface end to end: `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Each named helper in the prompt was searched for a live production caller.

## Symbol coverage (source-verified)

| Prompt symbol | Current location | Live caller / status |
|---|---|---|
| `TOOL_REGISTRY`, `providerVisibleTools`, `availableToolsForState`, `exportToolSchemas` | `tools/registry.ts:844–905, 968–970, 1054–1088, 1157–1217` | uniqueness asserted at L908–917; exported schemas use `tool.inputSchema` |
| `input-schema-fallbacks#TOOL_ARG_KEYS_BY_NAME`, `#fallbackArgKeysFor`; `tool-validation#validateToolArgs`; `registry-types#normalizeToolArgKeys`; `dispatcher#invokeTool` | `input-schema-fallbacks.ts:297, 1401–1420`; `tool-validation.ts:252–327`; `registry-types.ts:349–382`; `dispatcher.ts:944–966, 1361–1381` | dispatch validation + content-addressed idempotency live; source of RPA-01 |
| `operations#operationsToolEntries`, `power-system#reportGridOutage/#powerAvailable/#advancePowerNight` | `operations.ts:933–1043`; `power-system.ts:246–325, 233–242, 361–434` | Night caller `automation.ts:859`; storm/background callers `events.ts:1148–1149, 1255` |
| `infrastructure#infrastructureToolEntries`, `automation-assets#buyAutomationAsset/#serviceAutomationAsset` | `infrastructure.ts:131–840`; `automation-assets.ts:147–240, 499–549` | generator install via `installGenerator` on two paths (RPA-03) |
| `automation#runNightAutomations`, `automation-effects#applyAutomationEffect`, `scheduler/index#runScheduler`, `scheduler#schedulerToolEntries` | `automation.ts:547–876`; `automation-effects.ts:1002–1049`; `scheduler/index.ts:2307–2340`; `scheduler.ts:388–449` | single Night caller; proposed vs active orders; notices carry `needs_activation` |
| `carry-over#autoResumeDecision/#resumeConditionsMet/#applyResumeCancel` | `carry-over.ts:638–743, 222–266, 750–796` | all live; `sunkCostCents` always 0 at call sites (RPA-04) |
| `field-work#fieldWorkToolEntries`, `housing#invokeMoveHerd`, `infrastructure-assets#failedInfrastructureKinds/#failedStorageSpoilageFactor` | `field-work-irrigation-gates.ts:26–90`; `housing.ts:450–494`; `infrastructure-assets.ts:1203–1245` | failed-asset gates live across irrigation/housing/storage |
| `market-system#createMarketSystem`, `drying#grainNightShrinkLoss`, `observe#buildObservation` | `market-system.ts:433–482, 619–671`; `drying.ts`; `observe.ts#buildObservation` | Night shrink and notices live |
| `scoring#automationCapitalCents/#sensorCapitalCents/#assembleNav/#scoreFarmRun` | `scoring.ts:349–359, 362–380, 880–905, 1291+` | residuals and haircuts once; opt-in power bucket neutral by default |
| `ledger#postLedgerEntry`, `state/invariants#assertStateInvariants`, `infrastructure-assets#assertInfrastructureState` | `ledger.ts`; `state/invariants.ts:127–236`; `infrastructure-assets.ts:3021+` | integer cents, unique ids, next-tick parity asserted |

## Resolved since prior audit (verified, not re-reported)

- `get_power_status` now publishes `installedSwitchConditionPct` from persisted `generator_auto_transfer` assets (`operations.ts:1001–1005, 1015`).
- The purchase-install note now matches the install-at-purchase / notice-only Night effect split (`operations.ts:1039`, `automation-assets.ts:232–239`, `automation-effects.ts:1035–1045`).
- Selling a generator clears capacity, fuel and transfer switch (`automation-assets.ts:582–605`; CHANGELOG L143).
- `GENERATOR_REGISTRATION_KW/FUEL_L` constants are present and consumed by infrastructure registration (`power-system.ts:103–104`, `infrastructure.ts:233–234`).

## Evidence-class legend and limits

- **source-verified** — derived from a current static file/symbol read; used for every finding and stage claim here.
- **committed-artifact / historical** — dated docs/manifests and prior reports; used only as leads, never to establish current status.
- **runtime-probed** — none. No dispatcher run, no seed-1 probe, no golden-artifact regeneration.
- A source-only audit can establish a defect (RPA-01, RPA-04) or an impossibility/price gap (RPA-03), but must not claim runtime success. Persona profitability was not established.
- Line numbers are current-source leads; the named symbol is authoritative.
