# Stage 2 — Denial gate

Verdict: **Partially functional**. Evidence **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Current source | Result |
|---|---|---|
| Recorded denial | `COMMERCIAL_DENIAL_PREFIX` written only on adverse commercial decisions (`finance-credit.ts:274-281`); read by `commercialDenialOnRecord` (`credit.ts:688-695`) | Pass |
| Underwriting gate | `creditDecision` requires `commercialDenialOnRecord===true` and a non-null `commercialDenialScreen` (`credit.ts:231-249`) | Pass |
| Screen authority | `commercialDenialReason` from state-derived working-capital/DSCR/debt ratios (`calibrated-finance.ts:530-553`, `finance-credit.ts:228-239`) | Pass |
| Wrong authority | `supplier_credit` in `COMMERCIAL_CREDIT_PRODUCTS` (`finance-credit.ts:109-113`) → `SUPPLIER_HOLD` still writes the denial marker (276-281) | Fail (GOV-02) |
| Helper drift | `creditProductAvailable` only called for dealer financing (`machinery.ts:375`) | Fail (GOV-05, low) |

## Complete trace

- **Public tool**: `request_credit` (commercial product for the denial, then `government_direct`); `record_credit_denial` is advisory only.
- **Handler**: on an adverse commercial decision appends `commercial_denial:<product>` (idempotent when already recorded); on a government-direct request passes the recorded marker and screen into `creditDecision`.
- **Engine mutation**: only the applications seam changes on denial; no cash/debt.
- **Night caller**: none for the gate itself.
- **Observation**: `CREDIT_DENIED` data includes `reason`, `commercialScreen`, `fsaFallbackProduct`, `denialOnRecord`; `get_credit_status` discloses `denialOnRecord`.
- **Ledger/NAV**: none.
- **Exact symbols**: `COMMERCIAL_DENIAL_PREFIX`, `UNVERIFIED_DENIAL_CLAIM_PREFIX`, `commercialDenialOnRecord`, `commercialDenialReason`, `creditDecision`.

## Findings

GOV-02 (High), GOV-05 (Low). A caller-forged `record_credit_denial` claim is confirmed non-authoritative (returns `ADVISORY_ONLY`, writes only `unverified_denial_claim:`).

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. GOV-01 duplicate approved request still stacks a loan (money-mint risk); GOV-02..05 remain. Post-remediation context: OL-04 horizon guard returns `LEAD_TIME_EXCEEDS_HORIZON` before the guarantee fee posts. Current authoritative symbols: `src/farmbench/engine/credit.ts#lenderStandingTermFactor`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
