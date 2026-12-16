# Stage 1 - Orientation

- Status: **works**.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/tools/registry/advanced-systems.ts` ecosystem readout (~300-330), `src/farmbench/engine/ecosystem-markets.ts#ecosystemNavCents` (821), `#ecosystemPendingClawbackCents` (887).

## What works

The advanced-systems readout exposes, per record, the programme terms, status, issued credits and NAV value (`ecosystemNavCents`) and the projected clawback (`ecosystemPendingClawbackCents`), alongside the enrollment/verify/settle tools. Evidence status and practice requirements come from `ecosystemEvidenceKind` and `requiredActionsForPractice`. An agent can therefore see programme, evidence, credit units, payment terms and clawback exposure before acting.

## What is broken

The readout does not publish the settlement quote or the exact programme price per credit beside each record, so the agent must infer the payment from NAV (which subtracts the registry fee).

## Fix

Add `settlementQuoteCents`, `creditUnit` and `creditPriceCents` to the record readout.
