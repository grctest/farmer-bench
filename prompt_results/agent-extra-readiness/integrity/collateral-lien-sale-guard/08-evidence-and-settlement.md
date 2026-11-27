# Stage 8 — Evidence and settlement (verdict)

Final determination of whether pledged sales are blocked and covenant remedies cash-moving, with the evidence standard applied to every finding.

## Evidence standard

Findings in this folder cite a file/symbol pair plus its live-caller chain. **No `--seed 1` dispatcher probe was run**: `bun` is unavailable in this environment, and fabricating probe output would violate the audit contract. Consequently there is no runtime-observed cash delta in this document; the 25,000-cent fee and blocked-sale error codes are established from the posted ledger legs and early returns in source.

## What works (source-verified)

- Pledge writes a real marker and asset-derived value (`finance-credit.ts#pledge_collateral:663-748`; `lender.ts#resolveCollateralValueCents:570-591`).
- All enumerated sale outlets call `lienSaleGuard` before settlement and return `SALE_REQUIRES_LIEN_RELEASE` (Stage 3 table).
- `checkLenderCovenants` is called every Night from day 306 with computed NAV (`finance-system.ts:144` → `lending-night.ts:163`).
- `covenantRemedy` posts a balanced `professional_fees`/`cash` entry and syncs `finance.cashCents` (`lender.ts:828-851`; `ledger.ts#postLedgerEntry:141-200`).

## What does not work for an agent

1. No pledge/lien/payoff field in `get_lender_status` or `buildObservation` (F1).
2. `file_lender_package` description and `LIEN_LOCK_MODE`/`describeLienLock` contradict live wiring (F2).
3. A *blocked* collateral-sale attempt writes the `collateral_sold_without_consent` breach marker (F3).
4. Capex marker is written only by `buy_machine` (F4), cure-by equals check day and waiver fires once per year (F5), step-up is debt-side only and fee uses a generic account (F6).

## Overall verdict

**The narrow systems lens passes mechanically but fails agentic observability.** Sales of pledged assets are genuinely blocked and the covenant waiver genuinely moves cash; the benchmark would not score an advisory-only seam here. The most valuable fixes are read-side (F1) and documentation/semantics (F2, F3), not new enforcement machinery.
