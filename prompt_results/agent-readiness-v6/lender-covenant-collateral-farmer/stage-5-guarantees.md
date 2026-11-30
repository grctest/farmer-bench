# Stage 5 — Guarantees (lender-covenant farmer)

Stage verdict: **Fully functional by source.** Evidence: **source-verified**.

## Scope
`request_credit product=government_guaranteed` versus `get_lender_status whatIf=true guaranteePct=...`: underwriting, cap, lag, rate, fee posting, quote versus live credit mechanism.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `request_credit:141` accepts `government_guaranteed`; what-if args on `get_lender_status:1060`. | source-verified |
| Reachable | Underwriting prerequisites in `creditDecision:215`. | source-verified |
| Executed | `guaranteePricingCents:1032` feeds `lenderReadoutExtras:1106` and finance-credit underwriting (`:338`). | source-verified |
| Effective | What-if is a quote only; live request posts fee/cash/debt through finance handlers. | source-verified |
| Observable/recoverable | Status exposes `extras.guarantee` with `feeCents`; enabling tools on rejection. | source-verified |
| Settled/durable | Fee posts once in live path; `assertStateInvariants:115`. | source-verified |
| Repeatable/economical | Quote repeats without posting; no runtime probe. | source-verified (not runtime-probed) |

## Complete trace
- **Tool/action/schema:** `request_credit(product=government_guaranteed, ...)`, `get_lender_status(whatIf=true, guaranteePct=...)`.
- **Registration/availability:** `finance-credit.ts:141,159`; `finance.ts:1060`; `TOOL_REGISTRY:579`.
- **Handler:** finance-credit underwriting handler; lender status handler.
- **Engine mutation:** `lender.ts#guaranteePricingCents:1032`, `#lenderReadoutExtras:1106`; `credit.ts#creditDecision:215`, `#creditRateBps:677`.
- **Scheduler/Night caller:** disbursement settlement `finance.ts#settleDueCreditDisbursements:668`.
- **Persisted state/invariants:** credit requests/disbursements; `assertStateInvariants:115`.
- **Observation/alert:** guarantee quote in status; `buildObservation:2702`.
- **Ledger/NAV:** fee/cash/debt via `postLedgerEntry:141`.
- **Exact symbols:** `src/farmbench/engine/lender.ts:1032,1106`; `src/farmbench/engine/credit.ts:215,677`; `src/farmbench/tools/registry/finance.ts:1060`; `src/farmbench/tools/registry/finance-credit.ts:141,338`.

## Positive path
Preview a guarantee quote then request live credit; assert fee posts once and quote does not mutate state.

## Negative / guard path
Request above cap or with adverse prerequisites; assert underwriting rejection with enabling tool. M-43-3 re-verified fixed.

## Findings raised in this stage
None (M-43-3 fixed).

## Evidence caveat
Source-only at HEAD `b170effb`; runtime **not re-probed**. Persona params as in README.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/credit.ts#emergencyMicroDistressReason`, `src/farmbench/engine/lender.ts#recordWarehouseReceipt`, `src/farmbench/engine/lender.ts#hasWarehouseReceipt`. Historical stage analysis above is retained; no runtime probe was run.
