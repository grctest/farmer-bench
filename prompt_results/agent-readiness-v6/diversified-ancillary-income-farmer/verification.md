# Verification — Diversified/ancillary-income farmer

## Documents read

- `lat.md/agent-readiness.md`
- `lat.md/remediation-state.md`
- `lat.md/code-quality-improvements.md`
- `lat.md/tool-catalog.md`
- `lat.md/tool-plumbing.md`
- `lat.md/tools.md`
- `lat.md/navigation.md`
- `lat.md/state-model.md`
- `lat.md/state-seams.md`
- `lat.md/invariants.md`
- `lat.md/finance.md`
- `lat.md/finance-night.md`
- `lat.md/scoring.md`
- `lat.md/simulation.md`
- `lat.md/scheduler.md`
- `lat.md/events-markets.md`
- `lat.md/marketing-channels.md`
- `README.md`
- `CHANGELOG.md`
- `lat.md/enterprise-economics.md`
- `lat.md/land-water.md`
- `lat.md/environmental-systems.md`
- `lat.md/compliance-trade.md`
- `lat.md/marketing-channels.md`
- `lat.md/state-model.md`
- `lat.md/state-seams.md`

## Source modules read or symbol-inspected

- `src/farmbench/tools/registry.ts#TOOL_REGISTRY`
- `src/farmbench/tools/registry.ts#availableToolsForState`
- `src/farmbench/tools/registry.ts#providerVisibleTools`
- `src/farmbench/tools/registry.ts#exportToolSchemas`
- `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`
- `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`
- `src/farmbench/runner/tool-validation.ts#validateToolArgs`
- `src/farmbench/runner/dispatcher.ts#invokeTool`
- `src/farmbench/engine/active-domains.ts#activeDomains`
- `src/farmbench/engine/systems.ts#createStandardSystems`
- `src/farmbench/engine/tick.ts#runTick`
- `src/farmbench/engine/observe.ts#buildObservation`
- `src/farmbench/engine/ledger.ts#postLedgerEntry`
- `src/farmbench/engine/scoring.ts#scoreFarmRun`
- `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries`
- `src/farmbench/engine/diversified-enterprises.ts#hostAgritourism`
- `src/farmbench/engine/diversified-enterprises.ts#AGRITOURISM_OFFERINGS`
- `src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy`
- `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts`
- `src/farmbench/engine/power-system.ts#settlePowerExport`
- `src/farmbench/engine/power-system.ts#powerExportQuoteCents`
- `src/farmbench/engine/diversified-enterprises.ts#buildDigester`
- `src/farmbench/engine/diversified-enterprises.ts#settleBiogasRevenue`
- `src/farmbench/engine/diversified-enterprises.ts#applyDigestate`
- `src/farmbench/engine/ancillary-income.ts#ancillaryIncomeCents`
- `src/farmbench/engine/state/invariants-extra.ts#assertDiversifiedState`
- `src/farmbench/engine/non-crop-insurance.ts#policyActive`

## Method

Traced `TOOL_REGISTRY` → `providerVisibleTools` / `exportToolSchemas` → `availableToolsForState` → `validateToolArgs` / `normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/NAV/scoring → invariants using direct source reads and targeted symbol searches. A helper, constant, state field or notice without a live caller is recorded as advisory, not as a working loop.

## Evidence classes used

- **source-verified** for all registry/handler/engine/Night/observation/settlement/invariant traces.
- **committed-artifact** for `lat.md/` docs, root `README.md` and `CHANGELOG.md`.
- **No runtime-probed evidence.** No dispatcher probe, test, check chain, script, CLI command or live provider was run; no claim of a probe is made.

## Re-status of prior audit findings

- **F18-01 — PARTIALLY ADDRESSED:** `retire_enterprise` energy branch now pays the decommission payable up to available cash and reports `unpaidDecommissionCents` (diversification.ts:682-746), but still clears `energySites` so a state-derived liability readout is zero while the ledger payable remains.
- **F18-02 — STILL OPEN:** `settleBiogasRevenue` credits `other_income` for digestate value and debits `inventory` at settlement (diversified-enterprises.ts:1035-1051), creating non-cash income; the produced lot is real and is consumed by `applyDigestate`.

## Unresolved checks / blockers

- No fixed-seed 365-day dispatcher run was executed; terminal state, invariants and profitability are not runtime-probed.
- No `bun test`, check chain, script or live provider was run.
- Findings remain source-verified only and must be confirmed by an authorized fixed-seed probe before closure.

## Caveat

Source snapshot only. Other agents may edit source in parallel; no source, test, config, catalog or `lat.md/` file was modified during this audit. A source-only audit cannot assert that any dispatcher path succeeds or that the persona is profitable on a fixed seed.
