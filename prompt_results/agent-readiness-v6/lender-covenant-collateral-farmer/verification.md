# Verification — lender-covenant and collateral farmer

## Documents and source read

- Prompt: `prompts/43-lender-covenant-collateral-farmer.md` (full).
- Design docs: non-test `lat.md/` inventory and `lat.md/agent-readiness.md`; root `README.md` and `CHANGELOG.md` consulted.
- Source modules read or symbol-verified: `src/farmbench/tools/registry.ts`, `src/farmbench/runner/tool-validation.ts`, `src/farmbench/runner/dispatcher.ts`, `src/farmbench/tools/registry-types.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`, `src/farmbench/tools/registry/finance.ts` (`financeToolEntries`), `src/farmbench/tools/registry/finance-credit.ts` (`financeCreditToolEntries`, :163-188), `src/farmbench/engine/lender.ts` (`covenantInputsFromState`, `covenantResults`, `covenantRemedy`, `checkLenderCovenants`, `eligibleCollateralFromState`, `borrowingBaseFromState`, `recordCollateralPledge`, `recordLienRelease`, `lienSaleGuard`, `lenderPackageStatus`, `operatingLineRollover`, `rolloverOperatingLine`, `guaranteePricingCents` :818, extras :889-894), `src/farmbench/engine/finance/lending-night.ts` (`covenantsNight`, `interestAccrualNight`), `src/farmbench/engine/credit.ts` (`creditDecision` :226, `creditRateBps`, `applyOverdraftDistress`, `applyRatingEvent`, `commercialDenialOnRecord`, `creditAvailability` :545), `src/farmbench/engine/calibrated-finance.ts` (`commercialDenialReason` :452), `src/farmbench/engine/finance.ts` (`settleDueCreditDisbursements`), `src/farmbench/engine/observe-alerts.ts` (:657-679, :1423-1447), `src/farmbench/engine/scoring.ts` (:14, `scoreFarmRun`, `assertNavBreakdownReconciles`), `src/farmbench/engine/ledger.ts`, `src/farmbench/engine/state/invariants.ts`, `src/farmbench/tools/registry/markets.ts`, `machinery.ts`, `logistics.ts`, `market-channels.ts`.

## Evidence classes used

- **source-verified** for registry, schema, handler, caller and mutation claims, including the read-only guarantee path and the advisory denial screen.
- **committed-artifact** for published profitability flags.
- **historical** for prior v4 material used only as leads.
- No claim is labelled **runtime-probed**.

## What was not run

No `bun test`, full check chain, CLI commands, scripts, dispatcher probes, or live providers were executed. No seed/ruleset/opening scenario was played.

## Caveats and unresolved checks

- A parallel remediation stream (A1–A16) may have changed source after this snapshot; re-check live source before treating LC-6/LC-10/LC-16 as open.
- Clean/breached/denied credit-season reconciliation and profitability are unresolved without a runtime probe.
