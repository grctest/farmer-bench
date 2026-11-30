# Verification — combine-settings farmer

**Re-run metadata:** 2026-11-28, current source commit `b170effbbb0f7473ba89e2949e8633039fece41e`. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

**Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days (1460 ticks).

## Documents read (committed-artifact)

`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/navigation.md`, `lat.md/tool-domains.md`, `lat.md/crop-operations.md`, `lat.md/machinery-labor.md`, `lat.md/crops.md`, `lat.md/weather.md`, `lat.md/scheduler.md`, `lat.md/finance.md`, root `README.md`, `CHANGELOG.md`. Lat semantic search unavailable; direct reads used.

## Source modules read or symbol-inspected (source-verified)

- `tools/registry.ts#TOOL_REGISTRY:579-633`, `#validationSchemaFor:234-253`, `#fallbackInputSchema:256-269`, `#VALIDATION_ARG_KEYS:418-433`, `#REQUIRED_TOOL_ARGS.harvest_field:291`; `runner/tool-validation.ts#validateToolArgs:43-76`; `runner/dispatcher.ts:1291`; `tools/registry-types.ts#normalizeToolArgKeys:357+`; `tools/input-schema-fallbacks.ts#fallbackArgKeysFor:909-928`, `#COMMON_TOOL_ARG_KEYS:704-862`, `#SPRAY_HANDLER_ARG_KEYS:882`.
- `tools/registry/field-work.ts#harvest_field:418-438`, `#soil_test:707`; `tools/registry/schema-extras.ts#schemaWithExtraArgs:20-46`; `tools/registry/machinery.ts`, `machinery-configure.ts`, `machinery-repair.ts`, `machinery-logistics.ts`, `shop.ts`, `registry-work-order-harvest.ts:219-250,354-395`; `registry-work-orders.ts`; `registry-work-order-activation.ts`.
- `engine/harvest.ts#combineLossFromSettings:248`, `#headerMismatchOutcome:347`, `#rockIngestionOutcome:410`, `#harvestToInventory`, `#hasCombineLossApplied:22-25`; `engine/machinery.ts#combineRotorLossPct/#crackedGrainDockPct/#repairMachine/#machineGrounded/#coldStartFailureRisk`; `engine/machinery-system.ts:1270-1288`; `engine/calibrated-livestock.ts#axleLimitLb`; `engine/harvest-moisture.ts`; `engine/work-windows.ts#assessWorkWindow`; `engine/soil.ts#isTrafficable`; `engine/workforce.ts#workerSkillFactor`; `engine/scheduler/machine-capability.ts:710`; `engine/crop-completion.ts#combineLossApplied`; `engine/observe.ts#buildObservation`; `engine/state/invariants.ts`; `engine/scoring.ts`.

## Method

Traced registry → generated/declared schema → validation → `invokeTool` → handler → engine → Night → observation → ledger/NAV → invariants by direct reads. Direct string scans proved the five setting keys are absent from both schema vocabulary files; re-opened each prior finding's exact symbol and confirmed the mismatch-field removal and double-count guard. No dispatcher run, `bun test`, check chain or live provider.

## Evidence classes used

**source-verified** for current traces; **committed-artifact** for `lat.md/`/root docs; **historical** for prior text; no **runtime-probed** evidence.

## Re-status of prior findings

- **V32-01 — STILL OPEN, escalated Low→High.** Closed schema now actively rejects the advertised settings.
- **V32-02 — STILL OPEN (Low, verified guard).** Flag prevents double application.
- **V32-03 — FIXED.** Misleading mismatch-loss field removed; priced override is explicit.

## Unresolved checks / blockers

No fixed-seed 365-day run; terminal ledger, inventory, NAV and persona profitability not runtime-probed.

## Caveat

Source snapshot only; nothing outside this folder was modified. Source-only audit cannot assert dispatcher success or persona profitability.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT`, `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER`, `src/farmbench/engine/work-windows.ts#workWindowGateForOrder`; changed files `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/machinery-system.ts`, `src/farmbench/engine/work-windows.ts`, `src/farmbench/tools/registry-work-order-harvest.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
