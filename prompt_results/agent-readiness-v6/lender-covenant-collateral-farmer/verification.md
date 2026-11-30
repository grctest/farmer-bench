# Verification — lender-covenant and collateral farmer (re-run 2026-11-29)

**Metadata:** HEAD `b170effb`; prior snapshot `b22a8a34`; `lender.ts` +49, `finance-credit.ts` +23. No source, test, config, catalog, `lat.md/`, prompt or reference artifact modified.

## Documents read (committed-artifact)
`lat.md/agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`, `finance.md`, `finance-night.md`, `enterprise-economics.md`, `land-water.md`, `scoring.md`, root `README.md`, `CHANGELOG.md`.

## Source modules inspected (source-verified)
- `tools/registry.ts#TOOL_REGISTRY:579`, `#availableToolsForState:715`, `#providerVisibleTools:741`, `#exportToolSchemas:807`; `tools/input-schema-fallbacks.ts:232,909`; `runner/tool-validation.ts:43`; `tools/registry-types.ts:357`; `runner/dispatcher.ts:901`.
- `tools/registry/finance.ts#financeToolEntries:255` (`borrow_operating_line:259`, `request_emergency_micro:382`, `get_credit_status:938`, `get_lender_status:1060`); `tools/registry/finance-credit.ts#financeCreditToolEntries:137` (`request_credit:141`, `file_lender_package:501`, pledge `:678`, release `:768`, notice ids `:741,828`, sequence `:351,438`).
- `engine/lender.ts#lenderPackageStatus:99`, `#eligibleCollateralFromState:143` (zero classes `:163,165`, land equity `:154`), `#borrowingBaseFromState:171`, `#covenantResults:332`, `#covenantRemedy:403`, `#recordCollateralPledge:503`, `#recordLienRelease:615`, `#lienSaleGuard:663`, `#operatingLineRollover:707`, `#covenantInputsFromState:754`, `#checkLenderCovenants:798`, `#rolloverOperatingLine:952`, `#guaranteePricingCents:1032`, `#lenderReadoutExtras:1106`.
- `engine/credit.ts#creditDecision:215`, `#applyRatingEvent:428`, `#applyOverdraftDistress:529`, `#creditRateBps:677`, `#commercialDenialOnRecord:689`; `engine/calibrated-finance.ts#CALIBRATED_LENDERS`; `engine/finance.ts#settleDueCreditDisbursements:668`; `engine/finance/lending-night.ts#interestAccrualNight:64`, `#covenantsNight:147`.
- Outlet lien guards: `tools/registry/markets.ts#marketsToolEntries:223`, `tools/registry/machinery.ts`, `tools/registry/logistics.ts`, `tools/registry/market-channels.ts`.
- `engine/ledger.ts#postLedgerEntry:141`; `engine/scoring.ts#scoreFarmRun:968`, `#assertNavBreakdownReconciles:1084`; `engine/state/invariants.ts#assertStateInvariants:115`.

## Method
Direct reads and whole-tree symbol searches along registration → dispatcher → handler → engine → Night → observation → ledger/NAV → invariants. Prior fixed items re-confirmed by locating live callers; prior open items re-opened in changed owners.

## Evidence classes
**source-verified** for traces/statuses; **committed-artifact** for docs/baseline; **historical** for prior leads; **runtime-probed** none.

## Re-status of prior findings
M-43-1, M-43-2 still open; M-43-3, L-43-4 fixed; E-43-1 not verifiable.

## Unresolved checks / blockers
No fixed-seed 365-day dispatcher run; terminal state, invariants and persona profitability not runtime-probed. No test/check/script/provider execution.

## Caveat
Source snapshot at `b170effb`. Persona params: seed `--seed 1` (not executed), `standard`, default opening, 365 days (1,460 ticks). A source-only audit cannot assert dispatcher success or persona profitability.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: `src/farmbench/engine/credit.ts#emergencyMicroDistressReason`, `src/farmbench/engine/lender.ts#recordWarehouseReceipt`, `src/farmbench/engine/lender.ts#hasWarehouseReceipt`; changed files `src/farmbench/engine/credit.ts`, `src/farmbench/engine/lender.ts`, `src/farmbench/engine/finance/lending-night.ts`, `src/farmbench/tools/registry/finance-credit.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
