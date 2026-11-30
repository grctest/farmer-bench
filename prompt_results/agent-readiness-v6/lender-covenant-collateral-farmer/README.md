# Lender-covenant and collateral farmer — agent readiness v6 (re-run)

**Re-run metadata:** Re-audited 2026-11-29 from direct reads at HEAD `b170effb` (prior snapshot `b22a8a34`). `lender.ts` (+49), `finance-credit.ts` (+23), `finance.ts`, `credit.ts` and `markets.ts` were re-opened in current owners. Prior text is **historical** only.

## Overall verdict: Partially functional

Technical support (**source-verified**): covenant inputs/results, pledge/lien guards, review windows, guarantees, distress events and scheduled disbursements are wired through the public surface. Two Medium findings persist: `eligibleCollateralFromState` hardcodes identified-livestock and insured-growing-crop collateral to zero (`lender.ts:163,165`), and pledge/lien notice ids reuse array length (`finance-credit.ts:741,828`), so a release then re-pledge on one day reuses an id. Guarantee fee preview (M-43-3) and duplicate package-status reads (L-43-4) remain fixed.

Economic viability: **Not verifiable from source alone**; no fixed-seed persona run (no probe authorization).

## Persona parameters and evidence policy
- Seed `--seed 1` recorded, **not executed**; ruleset `standard`; default opening; 365-day horizon (1,460 ticks).
- Evidence: **source-verified**, **committed-artifact**, **historical**; **no runtime-probed** claim.

## Scope
Covenant keeper: satisfy lender tests, pledge/release collateral, guard liened assets, file packages in review windows, price guarantees. Daily cash positioning, production and marketing out of scope.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 2 (M-43-1, M-43-2) |
| Low | 0 |
| Economic (not verifiable) | 1 (E-43-1) |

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
1. **M-43-1 (Medium)** — `eligibleCollateralFromState` (`lender.ts:143-169`) hardcodes `livestockWithIdCents:0`, `insuredGrowingCropCents:0`; owned land equity is derived (`:154`).
2. **M-43-2 (Medium)** — notice ids use `${applications.length}` (`finance-credit.ts:741,828`); a monotonic `credit_request_seq` already exists in the same handler (`:351,438`).
3. **E-43-1** — persona economics not verifiable.

## Now-fixed / resolved items
- **M-43-3 — FIXED.** `lenderReadoutExtras:1106` returns `guaranteePricingCents:1032` including `feeCents`; `get_lender_status` passes caller `guaranteePct`.
- **L-43-4 — FIXED.** `lenderPackageStatus:99` is the single helper called from `finance.ts:301,1130` and `finance-credit.ts:585`.
Both **source-verified.**

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Current verdict: Partially functional.** Re-traced against current `src/` (post-remediation working tree); earlier commit/date metadata above is **historical** and prior status was never inherited.
**Core gaps:** Medium 2 open finding(s). Resolved: M-43-3 — guarantee fee preview; L-43-4 — duplicate package-status path. No runtime probe was run.

Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; the stage verdicts in the index above were renewed against current `src/`. Runtime behavior was not re-probed.
