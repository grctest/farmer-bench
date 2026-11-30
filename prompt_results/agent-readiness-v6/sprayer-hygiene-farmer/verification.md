# Verification — sprayer-hygiene farmer

**Re-run metadata:** 2026-11-28, current source commit `b170effbbb0f7473ba89e2949e8633039fece41e`. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

**Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days (1460 ticks).

## Documents read (committed-artifact)

`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/navigation.md`, `lat.md/tool-domains.md`, `lat.md/compliance-trade.md`, `lat.md/crop-operations.md`, `lat.md/crops.md`, `lat.md/precision-agronomy.md`, `lat.md/community-welfare.md`, `lat.md/weather.md`, `lat.md/finance.md`, root `README.md`, `CHANGELOG.md`. Lat semantic search unavailable; direct reads used.

## Source modules read or symbol-inspected (source-verified)

- `engine/sprayer-hygiene.ts` (full): `#PRODUCT_MODE`, `#registerSprayer:174`, `#changeoverReason:226`, `#recordContamination:246`, `#residueTestFromLot:314`, `#cleanSprayer:341`, `#disposeRinsate:466`, `#notifyPollinators:521`, `#inventoryPesticide:554`, `#pollinatorNoticeActive:591`, `#sprayEfficacyMultiplier:610`, `#storageEfficacyFactor:627`, `#sprayerHygieneAlerts:644`.
- `engine/crop-operations.ts#applySprayWorkOrder` (calls at `:717-722`, `:989-1007`); `engine/agronomy-spray-efficacy.ts:23`; `engine/bees.ts:997,1503`; `engine/food-safety.ts#residueTestOutcome`.
- `tools/registry/sprayer-hygiene.ts` (full: register/clean/rinsate/notify/inventory/status; `legal` at `:86`, apiary aliases `:117-122`); `tools/registry-work-orders.ts#createSprayWorkOrder`; `tools/registry.ts#TOOL_REGISTRY:579-633`, `#validationSchemaFor:234-253`, `#fallbackInputSchema:256-269`, `#REQUIRED_TOOL_ARGS.spray_field:281`; `tools/input-schema-fallbacks.ts#fallbackArgKeysFor:909-928`, `#COMMON_TOOL_ARG_KEYS:704-862`, `#SPRAY_HANDLER_ARG_KEYS:882`; `tools/registry-types.ts#normalizeToolArgKeys:357+`; `runner/tool-validation.ts#validateToolArgs:43-76`; `runner/dispatcher.ts:1291`.
- `engine/application-constraints.ts`; `tools/work-order-label-checks.ts#applySprayLabelChecks/#checkStandardSprayBlocks`; `engine/weather.ts#driftDepositionFactor`; `engine/community.ts#recordNeighbourComplaint/#adjustNeighbourStanding`; `engine/crop-interventions.ts#applySprayDriftComplaints`; `engine/finance/compliance-night.ts#inspectionLotteryNight`; `engine/observe.ts#buildObservation`; `engine/state/invariants-extra.ts#assertSprayerHygieneState`; `engine/state/invariants.ts`; `engine/scoring.ts#computeNav/#scoreFarmRun`.

## Method

Traced registry → generated/declared schema → validation → `invokeTool` → handler → engine → scheduler/Night → observation → ledger/NAV → invariants by direct reads and targeted symbol searches. Re-opened every prior finding's exact symbol; confirmed `sprayer-hygiene.ts` byte-stable, the `handHarvestCrewCovers`-style work-order callers unchanged, and direct string scans proving `apiaryId`, `shelfLifeDays`, `legal` absent from both schema vocabulary files while `siteId` is present. No dispatcher run, `bun test`, check chain or live provider.

## Evidence classes used

**source-verified** for current traces; **committed-artifact** for `lat.md/`/root docs; **historical** for prior text; no **runtime-probed** evidence.

## Re-status of prior findings

- **H-36-1 / H-36-2 — STILL OPEN (High).** Apiary-blind coverage and free/unlinked storage persist.
- **M-36-3 / M-36-1 — STILL OPEN (Medium).** machineId omission and unvalidated registration persist.
- **L-36-8 — STILL OPEN (Low).** `residueTestFromLot` definition-only.
- **L-36-5 / L-36-7 — FIXED.** Alias gaps closed in the fallback vocabulary.
- **L-36-9 — NEW (Low).** `legal` blocked by closed validation.

## Unresolved checks / blockers

No fixed-seed 365-day run; terminal hygiene/compliance state, ledger, NAV and persona profitability not runtime-probed.

## Caveat

Source snapshot only; nothing outside this folder was modified. Source-only audit cannot assert dispatcher success or persona profitability.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: `src/farmbench/engine/sprayer-hygiene.ts#PESTICIDE_STORAGE_CENTS_PER_L`, `src/farmbench/engine/sprayer-hygiene.ts#STORAGE_EFFICACY_HALF_LIFE_DAYS`, `src/farmbench/engine/application-constraints.ts#sprayDriftDecision`; changed files `src/farmbench/engine/sprayer-hygiene.ts`, `src/farmbench/engine/application-constraints.ts`, `src/farmbench/engine/community.ts`, `src/farmbench/tools/registry/sprayer-hygiene.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
