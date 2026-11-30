# Verification — Diversified / ancillary-income farmer (re-run)

**Re-run metadata:** 2026-11-28, current source `b170effb` (21:23 UTC). Re-verified after `d65e9624`, `b22a8a34`, `54238115`, `9fe6429a`. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

## Documents read (committed-artifact)

`lat.md/enterprise-economics.md`, `lat.md/land-water.md`, `lat.md/environmental-systems.md`, `lat.md/compliance-trade.md`, `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`, `lat.md/marketing-channels.md`, `lat.md/events-markets.md`, `lat.md/crops.md`, `lat.md/livestock-systems.md`, `lat.md/state-model.md`, `lat.md/state-seams.md`, `lat.md/invariants.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, root `README.md`, `CHANGELOG.md`.

## Source modules read or symbol-inspected (source-verified)

- `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries` — agritourism/offer (~100-140), power canonical/alias (250-352), `retire_enterprise` (621-754, energy branch 675-747).
- `src/farmbench/tools/registry.ts#TOOL_REGISTRY:579`; `input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`; `runner/dispatcher.ts#invokeTool:901`.
- `src/farmbench/engine/diversified-enterprises.ts#AGRITOURISM_OFFERINGS` / `#hostAgritourism` / `#convertFieldToEnergy` / `#settleEnergyContracts` / `#buildDigester` / `#settleBiogasRevenue:999-1088` / `#applyDigestate:1091-1201` / `#diversifiedDisposalProceedsCents` / `#diversifiedDecommissionLiabilityCents:397` / `#DIGESTATE_VALUE_CENTS_PER_KG:289`.
- `src/farmbench/engine/non-crop-insurance.ts#policyActive`; `power-system.ts#settlePowerExport` / `#powerExportQuoteCents:539`; `soil.ts#applyNutrients`; `ancillary-income.ts#ancillaryIncomeCents` / `#phaseAncillaryCapCents` / `#ancillaryDominanceGuard` / `#customWorkMarginCents` / `#customWorkLateLiabilityCents`.
- `src/farmbench/engine/custom-job-market.ts`; `finance-system.ts#createFinanceSystem`; `agronomy.ts#createAgronomySystem`; `land-enterprises.ts#landEnterpriseNavBucket`; `scoring.ts#scoreFarmRun` / `#environmentalQualityBreakdown`; `ledger.ts#postLedgerEntry`.
- `src/farmbench/engine/observe.ts#buildObservation`; `state/invariants.ts#assertStateInvariants`; `state/invariants-extra.ts#assertDiversifiedState`.

## Method

Traced registry → schemas → availability → dispatcher → handler → engine mutation → observation → ledger/NAV → invariants by direct reads and symbol searches. Checked caps, caller-rate rejection (`ignoredArgs`), annual idempotency, canonical/alias power export, digestate income recognition and retirement liability persistence.

## Evidence classes used

- **source-verified** for current traces and finding status.
- **committed-artifact** for `lat.md/` docs and root docs.
- **historical** for prior-audit leads.
- **runtime-probed**: none (no dispatcher probe, test, check chain, script or live provider).

## Re-status of prior findings

- **F18-01 — STILL OPEN:** `retire_enterprise` energy branch clears `energySites` and reports unpaid decommission without persisting it.
- **F18-02 — STILL OPEN:** `settleBiogasRevenue:1035-1051` credits `other_income` for digestate value at settlement without cost-of-production debit.

## Unresolved checks / blockers

- No fixed-seed 365-day dispatcher run; terminal state, invariants and profitability **not runtime-probed**.
- No tests/check chain/live provider (per prompt guardrails).

## Caveat

Source snapshot at `b170effb`. Other agents may edit source in parallel. A source-only audit cannot assert dispatcher success or persona profitability.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: `src/farmbench/engine/diversified-enterprises.ts#DIGESTATE_HANDLING_COST_CENTS_PER_KG`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`; changed files `src/farmbench/engine/diversified-enterprises.ts`, `src/farmbench/engine/power-system.ts`, `src/farmbench/engine/finance-system.ts`, `src/farmbench/tools/registry/diversification.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
