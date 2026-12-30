# Stage 2 — Denial gate

**Requirement:** `creditDecision` requires a recorded commercial denial or documented fallback
before the guaranteed product is available.

**Outcome:** Not functional (`source-verified`, not runtime-probed).

## End-to-end trace

| Layer | Symbol | Observed behaviour | Evidence |
|---|---|---|---|
| Public tool | `request_credit` (`src/farmbench/tools/registry/finance-credit.ts:239`) | Computes prerequisites from persisted state (`finance-credit.ts:371-400`) then calls `creditProductAvailable` (406) and `creditDecision` (411-431); the gate is `decision.approved` | source-verified |
| Gate set | `REQUIRES_COMMERCIAL_DENIAL` (`src/farmbench/engine/credit.ts:44`) | contains `government_direct` and `government_direct_ownership` only — **not** `government_guaranteed` | source-verified |
| Decision | `creditDecision` (`credit.ts:402`) | government_direct branch (418-455): `commercialDenialOnRecord !== true` → `COMMERCIAL_DENIAL_REQUIRED`; `commercialDenialScreen === null` → `NO_COMMERCIAL_DENIAL`; missing filings → `FILING_REQUIRED`; else approved with `creditProcessingLagDays` | source-verified |
| Available | `creditProductAvailable` (`credit.ts:796`) | mirrors the denial/screen checks (807-815) but not the filing checks | source-verified |
| Denial record | `COMMERCIAL_DENIAL_PREFIX = 'commercial_denial:'` (`credit.ts:853`) | only writer is `request_credit` at `finance-credit.ts:433-443`, and only for `equipment_term`, `dealer_financing`, `supplier_credit` when the decision is denied and the reason is not `SUPPLIER_HOLD` | source-verified |
| Calibrated screen | `commercialDenialReason` (`src/farmbench/engine/calibrated-finance.ts:569`), `fsaFallbackProduct` (`:595`) | computed in the handler (`finance-credit.ts:386-395`) and passed only as a `government_direct` prerequisite; no commercial product ever consults it | source-verified |
| Forged claim | `record_credit_denial` (`finance-credit.ts:914`) → `UNVERIFIED_DENIAL_CLAIM_PREFIX` (`credit.ts:856`) | writes `unverified_denial_claim:<product>`; `commercialDenialOnRecord` (`credit.ts:929`) prefix-matches `commercial_denial:` only | source-verified |
| Fallback leg | handler denial branch (`finance-credit.ts:459-477`) | returns `product: 'government_guaranteed'`, `lagDays: 14` (`CREDIT_FALLBACK_ADVISORY_LAG_DAYS`), `advisoryOnly: true`, `fallbackDisbursementScheduled: false`; nothing is scheduled | source-verified |
| Engine mutation | none on the fallback | no disbursement, no ledger posting, no rating move | source-verified |
| Night caller | none for the fallback | `settleDueCreditDisbursements` only processes scheduled items | source-verified |
| Observation | `get_credit_status` (`finance.ts:1333`) | returns `denialOnRecord`, `commercialDenialScreen`, `availabilityReason`, and `advisoryOnly`; `authoritativeProduct` becomes `government_direct` once a denial exists | source-verified |

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| `government_direct` blocked without a recorded commercial denial | Yes — `creditDecision` returns `COMMERCIAL_DENIAL_REQUIRED` | source-verified |
| `government_direct` blocked when the calibrated screen is null | Yes — `NO_COMMERCIAL_DENIAL` | source-verified |
| Recorded denial can be produced by the calibrated commercial screen | No — the screen is never a denial trigger for `equipment_term`, `dealer_financing` or `supplier_credit`; a B-rated farm that fails the screen is approved (GDC-02) | source-verified |
| The named fallback product (`government_guaranteed`) requires a denial | No — not in `REQUIRES_COMMERCIAL_DENIAL`; `request_credit(product: 'government_guaranteed')` approves with no denial, no plan and no projection (GDC-01) | source-verified |
| The named fallback is a documented fallback that pays | No — advisory-only, nothing scheduled (GDC-05) | source-verified |
| Caller-forged denial is non-authoritative | Yes — `record_credit_denial` prefix is ignored by `commercialDenialOnRecord` | source-verified |
| Rating C farm cannot bypass the gate | Yes — `creditDecision('C', ..., 'government_direct')` without prerequisites is rejected; `validity/exploits.ts:424` (committed-artifact) also asserts this | source-verified |

## Determination

**Not functional.** The gates are wired for `government_direct` and for the forged-claim path,
but the instrument described as the guaranteed fallback (`government_guaranteed`) is not gated
at all: it is a guaranteed loan available on request, with no recorded denial, no farm plan and
no cash-flow projection. Separately, the calibrated commercial-denial screen never denies a
commercial product, so the only way to mint a `commercial_denial:` marker is a rating-driven
refusal (rating C on an equipment request, rating D on a commercial request). At the default
rating B no commercial product is refused by the calibrated triggers, so a distressed farm
whose ratios trip the disclosure screen can still be approved commercially and never unlock the
direct product.

