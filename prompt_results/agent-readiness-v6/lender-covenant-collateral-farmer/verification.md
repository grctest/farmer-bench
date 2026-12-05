# 43 Verification — what was checked, what was not

## Method compliance

- No bash/shell tool was used for any reason. No tests, lint, typecheck, `lat check`, scripts, or providers were run. Audit tools used: read, glob, grep, lat_locate (locate returned no matches for the queried headings; direct reads of `lat.md/` files were used instead), write (only under `prompt_results/agent-readiness-v6/lender-covenant-collateral-farmer/`).
- No source, tests, catalogs, config, `lat.md/`, or prompts were modified. Writes are confined to this audit folder.
- **Runtime was NOT re-probed** (no operator-authorized dispatcher probe). Therefore no claim below asserts that a dispatcher path *succeeds*; claims are source-verified trace facts, source-derived arithmetic, grep-verified caller presence, or historical labels. Evidence classes used per prompt: **source-verified**, **historical**, **committed-artifact** (none relied upon), **runtime-probed** (none).

## Source trace performed

`TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` (idempotency cache, phase/round guards) → handlers in `finance.ts`/`finance-credit.ts` → engine `lender.ts`, `credit.ts`, `finance.ts`, `calibrated-finance.ts` → Night composer `finance-system.ts` → `lending-night.ts` (`interestAccrualNight`, `covenantsNight`) → `settleDueCreditDisbursements` → ledger `postLedgerEntry` → `computeNav`/`scoreFarmRun` → `assertStateInvariants` (signature located; body not line-audited — noted as located-not-traced in §3.7).

Symbol-existence greps (live callers verified, not assumed): `covenantInputsFromState`, `covenantResults`, `covenantRemedy`, `checkLenderCovenants`, `covenantsNight`, `eligibleCollateralFromState`, `borrowingBaseFromState`, `recordCollateralPledge`, `recordLienRelease`, `lienSaleGuard`, `lenderPackageStatus`, `operatingLineRollover`, `rolloverOperatingLine`, `guaranteePricingCents`, `emergencyMicroDistressReason`, `recordWarehouseReceipt`, `hasWarehouseReceipt`, `creditDecision`, `creditRateBps`, `applyOverdraftDistress`, `applyRatingEvent`, `commercialDenialOnRecord`, `settleDueCreditDisbursements`, `CALIBRATED_LENDERS`. All named symbols exist in current source except where a finding states the opposite (e.g. no removal site for F43-2 markers — a grep-absence claim scoped to `src/`).

## Known limits of this audit

1. `input-schema-fallbacks.json` is a single long line; generated fallback keys per tool could not be line-verified. F43-5 is therefore framed as TS-source parity unproven, with an exact probe (exported schema inspection) specified — not asserted as a confirmed provider rejection.
2. Lien-outlet coverage is grep-scoped to the sale paths listed in §3; a fully exhaustive outlet census would need a runtime/cartography pass.
3. `assertStateInvariants` and parts of `scoring.ts` were located by signature, not fully traced. NAV claims rely on `computeNav` call sites and lat-documented lien-agnostic scoring.
4. No committed artifact (reference baseline, golden shards) was used as proof of current behaviour; `README.md`'s statement that published scripted seeds are unprofitable was read as context only.

## Proposed maintainer probes (not run)

Fixed-seed dispatcher probes for each finding's positive/negative regressions in `findings-and-fixes.md`, e.g.: guarantee request → scheduled amount inspection; unconsented borrow → day-306 covenant state across two year boundaries; refused lien sale → marker persistence; repeat `record_returned_payment` idempotency; `pay_off_lien` with secured term loan. Each probe should record seed, ruleset (single-mode per README), opening scenario, and 365-day horizon, and must be run only under explicit operator authorization.

## Verdict restated

**Partially functional.** Technical support: partial (loops live in source; cure/guarantee/payoff defects). Economic viability: not established (no probe; F43-1/F43-2 change the persona's core economics). Runtime success is not claimed anywhere in this pack.
