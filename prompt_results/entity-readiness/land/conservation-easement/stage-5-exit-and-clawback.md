# Stage 5 — Exit and clawback (conservation easement)

Verdict: **Partially functional** [source-verified].

`terminateLandEnterprise` (`land-enterprises.ts:379-474`) restores the field (deletes `enterpriseUse` and `enrolledAcres` for a cropping-restricting kind, `:442-453`), removes the enrollment, and appends one `LandEnterpriseCycle` (`:395-402,466-470`). The clawback is `round(annualPaymentCents × EARLY_EXIT_CLAWBACK_SHARE)` with `EARLY_EXIT_CLAWBACK_SHARE = 0.2` (`:109,392-394`). One `postLedgerEntry` debits the enterprise account and credits `cash` up to available cash, with the remainder to `accounts_payable` (`:403-440`) — the exit posts once and cannot mint. `landEnterpriseClawbackPreviewCents` (`:723-737`) and `clawbackPreviews` in the status view disclose the exact amount.

The duty path is also live, not notice-only: `honourLandEnterpriseDuty` (`:477-540`) acknowledges a duty before its due day, and `advanceLandEnterpriseNight` (`:548-654`, called from `events.ts:1234` on night ticks) claws back the same 20% share for each unhonoured duty past due (`:566-571`), stamps `breached: true` so it cannot repeat (`:577-586`), and posts one ledger entry plus a `LAND_ENTERPRISE_BREACH` notice (`:587-640`). `landEnterpriseAlerts` (`:657-694`) publishes duty deadlines and `enablingTool: 'honour_land_enterprise_duty'`.

Open gaps:

- **CE-04 (Medium):** `enrollLandEnterprise` checks `field.enterpriseUse` (`:230-232`) but never `field.cropStand`. Enrolling a field that already carries a standing crop is accepted; acres leave cropping/enter the easement while the stand is still present, and no harvest gate is keyed to enrollment (`engine/crop-completion-harvest.ts#applyHarvestCompletion` has no `enterpriseUse`/`enrolledAcres` reference; `registry-work-order-harvest.ts:700` calls `planHarvestFanout` without a croppable-acre field). The stand is stranded or double-used.
- **CE-01 (Critical) — RESOLVED:** the appended cycle and same-field/same-year guard (`:223-226`) block re-enrollment after exit, closing the 80%-per-cycle mint. Termination followed by re-enrollment on a **different** field or in a **later crop year** is legitimate and still works.
- **CE-05 (Not verifiable):** no fixed-seed dispatcher probe was authorized; economics cannot be confirmed from source alone.

## Complete trace

| Stage gate | Public tool | Handler | Mutation | Night caller | Observation | Ledger effect | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|
| Recoverable | `terminate_land_enterprise` (order 159) | `registry/land-enterprises.ts:73-91` → `terminateLandEnterprise` | field freed, enrollment removed, one `LandEnterpriseCycle` appended | n/a | `clawbackPreviews`, `cycles` in status view | debit enterprise account / credit cash (+ payable), 20% once | `land-enterprises.ts:379-474`, `#EARLY_EXIT_CLAWBACK_SHARE:109` | source-verified |
| Dutiful | `honour_land_enterprise_duty` (order 159.5) | `registry/land-enterprises.ts:103-121` → `honourLandEnterpriseDuty` | duty acknowledged | `advanceLandEnterpriseNight` breach fallback | `landEnterpriseAlerts` enabling tool + deadlines | none on honour | `land-enterprises.ts:477-540,657-694` | source-verified |
| Settled/Night | none (automatic) | `advanceLandEnterpriseNight` on night phase | `breached: true` on overdue duties | `events.ts:1234` | `LAND_ENTERPRISE_BREACH` notice | 20% clawback × breached/duty count, cash then payable | `land-enterprises.ts:548-654` | source-verified |
| Repeatability | same | duplicate/cycle guard | none on refusal | none | `cycles` published | none | `land-enterprises.ts:218-229,395-402` | source-verified |

## Evidence matrix

| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Termination frees field and posts 20% clawback once | `land-enterprises.ts:392-474` | source-verified | pass |
| Clawback remainder becomes `accounts_payable`, cash never negative | `land-enterprises.ts:403-440` | source-verified | pass |
| Unhonoured duty claws back 20% once per enrollment and is stamped breached | `land-enterprises.ts:548-654`; `events.ts:1234` | source-verified | pass |
| Same-field/same-year re-enrollment blocked by cycle | `land-enterprises.ts:218-229,466-470` | source-verified | pass — CE-01 resolved |
| Standing crop not refused at enrollment; no harvest gate keyed to enrollment | `land-enterprises.ts:230-232`; `registry-work-order-harvest.ts:700`; `crop-completion-harvest.ts#applyHarvestCompletion` | source-verified | **CE-04 (Medium)** |
| Honest economics | none (no probe) | not verifiable | **CE-05** |

## Resolved since prior audit

- **CE-01 (Critical) resolved:** termination now appends a `LandEnterpriseCycle` and enrollment refuses the same field/crop-year; the prior "enroll → terminate → re-enroll mints 80% per cycle" path is closed [source-verified].
