# Verification — lender-covenant and collateral farmer

**Re-run metadata:** 2026-11-28, current source commit `b22a8a34` (2026-11-28 01:32 UTC), re-verified after `d65e9624` and `b22a8a34`. Prior v6 deliverables dated 2026-11-27. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

## Documents read (committed-artifact)

- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`
- `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/navigation.md`
- `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/enterprise-economics.md`, `lat.md/land-water.md`, `lat.md/scoring.md`
- `README.md`, `CHANGELOG.md`

## Source modules read or symbol-inspected (source-verified)

- `src/farmbench/tools/registry.ts#TOOL_REGISTRY` / `#providerVisibleTools` / `#availableToolsForState` / `#exportToolSchemas`
- `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` / `#fallbackArgKeysFor`
- `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `tools/registry-types.ts#normalizeToolArgKeys`, `runner/dispatcher.ts#invokeTool`
- `src/farmbench/tools/registry/finance.ts#financeToolEntries` / `#get_lender:1030` (whatIf at `:1036,1095`, guarantee at `:1174`) / `#lenderPackageStatus:294,1099`
- `src/farmbench/tools/registry/finance-credit.ts#financeCreditToolEntries` / `:570` / `:726` / `:813`; `tools/registry/markets.ts#marketsToolEntries`; `tools/registry/machinery.ts#machineryToolEntries`; `tools/registry/logistics.ts#logisticsToolEntries`; `tools/registry/market-channels.ts#marketChannelsToolEntries`
- `src/farmbench/engine/lender.ts#covenantInputsFromState` / `#covenantResults` / `#covenantRemedy` / `#checkLenderCovenants` / `#eligibleCollateralFromState:141` / `#borrowingBaseFromState:169` / `#recordCollateralPledge` / `#recordLienRelease` / `#lienSaleGuard` / `#lenderPackageStatus:97` / `#operatingLineRollover` / `#rolloverOperatingLine` / `#guaranteePricingCents:1007` / `#lenderReadoutExtras:1081`
- `src/farmbench/engine/finance/lending-night.ts#covenantsNight` / `#interestAccrualNight`
- `src/farmbench/engine/credit.ts#creditDecision:215` / `#creditRateBps:677` / `#applyOverdraftDistress` / `#applyRatingEvent` / `#commercialDenialOnRecord`; `engine/calibrated-finance.ts#CALIBRATED_LENDERS`
- `src/farmbench/engine/finance.ts#settleDueCreditDisbursements`; `engine/ledger.ts#postLedgerEntry`; `engine/scoring.ts#scoreFarmRun` / `#assertNavBreakdownReconciles`; `engine/state/invariants.ts#assertStateInvariants`

## Method

Traced schema/availability → dispatcher → handler → engine mutation → Night → observation → ledger/NAV/scoring → invariants by direct source reads and targeted symbol searches. `lenderReadoutExtras` and the single `lenderPackageStatus` helper were re-read to confirm the guarantee-fee and duplicate-read fixes.

## Evidence classes used

- **source-verified** for all current traces and finding statuses.
- **committed-artifact** for `lat.md/` docs, root `README.md`, `CHANGELOG.md`.
- **historical** for prior-audit claims retained only as leads.
- No **runtime-probed** evidence.

## Re-status of prior audit findings

- **M-43-1 — STILL OPEN. M-43-2 — STILL OPEN. M-43-3 — FIXED. L-43-4 — FIXED.**

## Unresolved checks / blockers

- No fixed-seed 365-day dispatcher run; terminal state, invariants and persona profitability are not runtime-probed.
- No `bun test`, check chain, script or live provider was run.

## Caveat

Source snapshot only at commit `b22a8a34`. Persona params recorded in every artifact: seed `--seed 1` (not executed), `standard` rulesetId, default opening, 365-day horizon (1460 ticks). A source-only audit cannot assert dispatcher success or persona profitability.
