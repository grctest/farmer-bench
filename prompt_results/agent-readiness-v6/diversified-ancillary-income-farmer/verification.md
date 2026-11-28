# Verification — Diversified/ancillary-income farmer

**Re-run metadata:** 2026-11-28, current source commit `b22a8a34` (2026-11-28 01:32 UTC), re-verified after `d65e9624` and `b22a8a34`. Prior v6 deliverables were committed at `265dcc16`. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

## Documents read (committed-artifact)

- `lat.md/agent-readiness.md`
- `lat.md/remediation-state.md`
- `lat.md/code-quality-improvements.md`
- `lat.md/tool-catalog.md`
- `lat.md/tool-plumbing.md`
- `lat.md/tools.md`
- `lat.md/navigation.md`
- `lat.md/enterprise-economics.md`
- `lat.md/land-water.md`
- `lat.md/environmental-systems.md`
- `lat.md/compliance-trade.md`
- `lat.md/finance.md`
- `lat.md/finance-night.md`
- `lat.md/scoring.md`
- `lat.md/marketing-channels.md`
- `lat.md/events-markets.md`
- `lat.md/crops.md`
- `lat.md/livestock-systems.md`
- `lat.md/state-model.md`
- `lat.md/state-seams.md`
- `lat.md/invariants.md`
- `README.md`
- `CHANGELOG.md`

## Source modules read or symbol-inspected (source-verified)

- `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries:621-815`
- `src/farmbench/tools/registry.ts#TOOL_REGISTRY` / `#exportToolSchemas`
- `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`
- `src/farmbench/engine/diversified-enterprises.ts#hostAgritourism` / `#AGRITOURISM_OFFERINGS` / `#convertFieldToEnergy` / `#settleEnergyContracts` / `#buildDigester` / `#settleBiogasRevenue:999-1078` / `#applyDigestate:1125-1155` / `#diversifiedDisposalProceedsCents` / `#diversifiedDecommissionLiabilityCents:397`
- `src/farmbench/engine/non-crop-insurance.ts#policyActive`
- `src/farmbench/engine/power-system.ts#settlePowerExport` / `#powerExportQuoteCents`
- `src/farmbench/engine/soil.ts#applyNutrients`
- `src/farmbench/engine/ancillary-income.ts#ancillaryIncomeCents` / `#phaseAncillaryCapCents` / `#ancillaryDominanceGuard` / `#customWorkMarginCents` / `#customWorkLateLiabilityCents`
- `src/farmbench/tools/registry/finance.ts#financeToolEntries`
- `src/farmbench/engine/state/invariants-extra.ts#assertDiversifiedState`
- `src/farmbench/engine/agronomy.ts#createAgronomySystem`
- `src/farmbench/engine/scoring.ts#scoreFarmRun` / `#environmentalQualityBreakdown`
- `src/farmbench/engine/land-enterprises.ts#landEnterpriseNavBucket`
- `src/farmbench/engine/finance-system.ts#createFinanceSystem`
- `src/farmbench/engine/observe.ts#buildObservation`
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants`
- `src/farmbench/runner/dispatcher.ts#invokeTool`

## Method

Traced `TOOL_REGISTRY` → `providerVisibleTools` / `exportToolSchemas` → `availableToolsForState` → `validateToolArgs` / `normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/NAV/scoring → invariants by direct source reads and targeted symbol searches. Every prior finding's exact symbol was re-opened; `diversification.ts` and `diversified-enterprises.ts` were confirmed unchanged since `265dcc16`.

## Evidence classes used

- **source-verified** for all current traces and finding statuses.
- **committed-artifact** for `lat.md/` docs, root `README.md`, `CHANGELOG.md`.
- **historical** for prior-audit claims retained only as leads.
- No **runtime-probed** evidence: no dispatcher probe, test, check chain, script, CLI command or live provider was run.

## Re-status of prior audit findings

- **F18-01 — STILL OPEN:** energy retirement clears sites while a decommission payable may remain unpaid.
- **F18-02 — STILL OPEN:** biogas settlement credits non-cash digestate inventory value to `other_income`.

## Unresolved checks / blockers

- No fixed-seed 365-day dispatcher run was executed; terminal state, invariants and profitability are not runtime-probed.
- No `bun test`, check chain, script or live provider was run.

## Caveat

Source snapshot only. Other agents may edit source in parallel; no source, test, config, catalog, golden artifact or `lat.md/` file was modified. A source-only audit cannot assert that any dispatcher path succeeds or that the persona is profitable on a fixed seed.
