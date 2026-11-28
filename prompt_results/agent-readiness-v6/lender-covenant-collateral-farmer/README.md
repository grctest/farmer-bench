# Lender-covenant and collateral farmer — agent readiness v6

**Re-run metadata:** Re-audited 2026-11-28 against current source at commit `b22a8a34` (2026-11-28 01:32 UTC). Prior v6 deliverables were dated 2026-11-27 (committed at `265dcc16`); every claimed gap was re-verified by direct reads after `d65e9624` and `b22a8a34`. Prior audit text is retained only as **historical** leads. Note that `guaranteePricingCents` now lives in `lender.ts` and `creditDecision`/`creditRateBps` in `credit.ts`; current owners were used.

## Overall verdict: Partially functional

Technical support: covenant tests, collateral pledging/lien guards, review windows, guarantees, distress tools and credit settlement are source-supported. Two Medium defects remain: two advertised collateral classes are hardcoded to zero in the borrowing base, and pledge/lien notice ids derive from the applications array length. The guarantee-fee preview and duplicate package-status read path are now fixed.

Economic viability: **Not verifiable from source alone.** No fixed-seed persona run was executed.

## Persona parameters and evidence policy

- Seed: `--seed 1` (persona parameter recorded; dispatcher run NOT executed).
- RulesetId: `standard`; livestock detail: `herd`; opening scenario id: default/base opening state; horizon: 365 days (1460 ticks).
- Evidence classes used: **source-verified**, **committed-artifact**, **historical**. No **runtime-probed** claim.

## Scope

Covenant keeper: satisfy lender tests, pledge/release collateral, guard liened assets, file packages in review windows, price guarantees. No daily cash positioning, production depth or marketing audit.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 2 |
| Low | 0 |
| Economic (not verifiable) | 1 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully functional by source | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Covenant tests | Fully functional by source | [stage-2-covenant-tests.md](stage-2-covenant-tests.md) |
| 3 | Collateral | Partially functional | [stage-3-collateral.md](stage-3-collateral.md) |
| 4 | Review windows | Fully functional by source | [stage-4-review-windows.md](stage-4-review-windows.md) |
| 5 | Guarantees | Fully functional by source | [stage-5-guarantees.md](stage-5-guarantees.md) |
| 6 | Distress interaction | Fully functional by source | [stage-6-distress-interaction.md](stage-6-distress-interaction.md) |
| 7 | Credit access | Not verifiable | [stage-7-credit-access.md](stage-7-credit-access.md) |

## Top open issues

1. M-43-1 (**Medium**) — `eligibleCollateralFromState` (`lender.ts:158-165`) hardcodes `livestockWithIdCents:0` and `insuredGrowingCropCents:0`; those advertised classes cannot raise `borrowingBaseFromState`. Owned-land equity is now state-derived.
2. M-43-2 (**Medium**) — pledge/lien-release notice ids use `NOTICE-PLEDGE-<year>-<day>-${applications.length}` (`tools/registry/finance-credit.ts:726,813`), reusing ids after a release shrinks the applications array.
3. E-43-1 — persona economics not verifiable without a fixed-seed run.

## Now-fixed / re-verified fixed items

- **M-43-3 — FIXED (re-verified).** `get_lender_status whatIf=true guaranteePct=...` now returns `extras.guarantee` from `lenderReadoutExtras` → `guaranteePricingCents`, including `feeCents`, matching the cash posted by `request_credit` (`finance.ts:1095,1174`; `lender.ts:1081-1116`). **source-verified.**
- **L-43-4 — FIXED (re-verified).** Both `finance.ts#get_lender` (`:294` helper, `:1099`) and `finance-credit.ts:570` route through the single `lender.ts#lenderPackageStatus:97`; duplicate display paths unified. **source-verified.**

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
