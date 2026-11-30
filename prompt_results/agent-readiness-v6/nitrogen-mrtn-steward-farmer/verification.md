# Verification — nitrogen-MRTN steward farmer

**Re-run metadata:** 2026-11-28, current source commit `b170effbbb0f7473ba89e2949e8633039fece41e`. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening default/base (not probed) · horizon 365 days (1460 ticks).

## Documents read (committed-artifact)

`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/navigation.md`, `lat.md/tool-domains.md`, `lat.md/crops.md`, `lat.md/crop-operations.md`, `lat.md/nutrient-herd-detail.md`, `lat.md/precision-agronomy.md`, `lat.md/environmental-systems.md`, `lat.md/weather.md`, `lat.md/scheduler.md`, root `README.md`, `CHANGELOG.md`.

Lat semantic search returned no results (no configured key), so grounding used the prompt's permitted direct reads.

## Source modules read or symbol-inspected (source-verified)

- `tools/registry.ts#TOOL_REGISTRY:579-633`, `#validationSchemaFor:234-253`, `#fallbackInputSchema:256-269`, `#VALIDATION_ARG_KEYS:418-433`, `#exportToolSchemas:807+`; `runner/tool-validation.ts#validateToolArgs:43-76`; `runner/dispatcher.ts:1290-1301`; `tools/registry-types.ts#normalizeToolArgKeys:357+`; `tools/input-schema-fallbacks.ts#fallbackArgKeysFor:909-928`, `#COMMON_TOOL_ARG_KEYS:704-862`.
- `tools/registry/observe.ts#get_corn_mrtn_n_rate_band:678-852` (credit disclosure `:793-847`); `tools/registry/observability.ts`; `tools/registry/field-work.ts#fieldWorkToolEntries:415-438`; `tools/registry/inputs.ts`; `tools/registry/manure.ts`; `tools/registry-work-orders.ts:1104-1113`.
- `engine/nutrient-recommendations.ts:177,214,454-472,549`; `engine/nutrient-timing.ts:126`; `engine/nutrient-demand.ts`; `engine/fertilizer.ts`; `engine/soil.ts`; `engine/soil-test.ts`; `engine/crop-nutrients.ts`; `engine/crop-completion.ts`; `engine/manure-application.ts`; `engine/observe.ts#buildObservation`; `engine/state/invariants.ts`; `engine/scoring.ts`.

## Method

Traced `TOOL_REGISTRY` → generated/declared schema → `validateToolArgs` → `invokeTool` → handler → engine mutation → Night → observation → ledger/NAV → invariants by direct reads. Whole-tree string/symbol searches confirmed `nitrateCreditDecay`, `SOYBEAN_NITROGEN_CREDIT_BAND`/`ALFALFA_NITROGEN_CREDIT_BANDS` have no callers, and that `previousCropId`/`previous_crop` appear in neither schema vocabulary file. No dispatcher run, `bun test`, check chain or live provider was executed.

## Evidence classes used

- **source-verified** for all current traces and finding statuses.
- **committed-artifact** for `lat.md/` docs and root README/CHANGELOG.
- **historical** for prior audit text retained only as leads.
- No **runtime-probed** evidence.

## Re-status of prior audit findings

- **V29-01 — STILL OPEN (Medium).** Definition-only caller search.
- **V29-02 — STILL OPEN (Low residual; previously downgraded).** Disclosure present, builder rate not emitted.
- **V29-03 — STILL OPEN (Low).** Bands remain dead metadata.
- **V29-04 — NEW (High).** Closed validation schema rejects the required guidance argument.

## Unresolved checks / blockers

No fixed-seed 365-day dispatcher run; terminal nutrient mass balance, ledger, NAV and persona profitability are not runtime-probed. Manure reachability depends on the recorded opening; not probed.

## Caveat

Source snapshot only. Other agents may edit source in parallel; nothing outside this folder was modified. A source-only audit cannot assert dispatcher success or persona profitability.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: `src/farmbench/engine/fertilizer.ts#nitrogenRetentionForApplication`, `src/farmbench/engine/soil.ts#nitrateLeachingKgHa`, `src/farmbench/engine/soil.ts#runoffForField`; changed files `src/farmbench/engine/fertilizer.ts`, `src/farmbench/engine/soil.ts`, `src/farmbench/engine/crop-nutrients.ts`, `src/farmbench/tools/registry/observability.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
