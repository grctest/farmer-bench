# Stage 8 — Failure modes and recovery — crop insurance policy

Verdict: **Partial**. Insufficient cash, ineligible crop, missed notice, duplicate settlement and blocked sale fail specifically and non-destructively; the cash-poor fraud path posts no payable.

## Evidence matrix

| Failure | Evidence class | Source symbol | Status |
|---|---|---|---|
| Insufficient cash at enrollment | source-verified | `enroll_insurance` funds check | recoverable |
| Missed notice denies claim | source-verified | `insurance-night.ts` notice window | recoverable, non-destructive |
| Duplicate settlement | source-verified | `settledYear` stamp | idempotent |
| Fraud fine with no cash | source-verified | `insurance-night.ts:188` | CI-02 |
| Blocked sale | source-verified | `lienSaleGuard` | specific code |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | `enroll_insurance`, `report_crop_loss`, sale tools |
| Exact schema | no caller price/amount bypass |
| Registration / availability | gated by state |
| Handler | specific codes `VALIDATION_ERROR`, `INSURANCE_FRAUD`, `SALE_REQUIRES_LIEN_RELEASE` |
| Engine mutation | rejected paths return original state |
| Scheduler/Night caller | denial logic in Night |
| Persisted state / invariants | no mutation on rejection |
| Observation / alert | denial notices with reasons |
| Ledger / NAV settlement | no posting on rejection; CI-02 exception |
| Exact source symbols | `insurance-night.ts`, `lienSaleGuard` |
| Evidence class | source-verified |

## Findings raised here
CI-02 recurs here (fraud path is non-destructive but waives the published liability when cash is short).

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. CI-01 stale prompt deadlines; CI-02 fraud fine skipped when cash short; CI-03 economics; CI-04 standing-neutral. Post-remediation context:  Current authoritative symbols: `src/farmbench/engine/insurance-engine.ts#indemnityCentsFromPolicy`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
