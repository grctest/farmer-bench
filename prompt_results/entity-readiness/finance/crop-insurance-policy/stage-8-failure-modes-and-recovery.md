# Stage 8 — Failure modes and recovery

**Stage verdict:** Mostly functional; failures are specific and non-destructive except the premium-billing cash case. **Evidence class:** `source-verified`.

## Trace

| Field | Current source |
|---|---|
| Public tool / action | `enroll_insurance`, `report_crop_loss`, `claim_prevented_planting`, `appeal_insurance_denial`, sale outlets. |
| Dispatcher guard | `runner/dispatcher.ts#invokeToolCore` applies validation, idempotency and code classification; `runner/tool-validation.ts#validateToolArgs#unsupportedToolArgs` enforces the ignored-argument policy; `tools/tool-codes.ts#classifyToolError`. |
| Handler | `insurance.ts#insuranceToolEntries` rejection branches; `insurance-night.ts#insuranceSettlementNight`; `lender.ts#lienSaleGuard`. |
| Ledger/NAV | Every accepted settlement is a balanced posting; rejected calls return the input state unchanged. |

## Evidence matrix

| Failure mode | Specific code / behavior | Non-destructive & recoverable | Evidence |
|---|---|---|---|
| Insufficient cash | Enrollment charges no cash; at Night `insuranceBillingNight` debits `cash` with no guard, so cash can go negative (overdraft distress applies elsewhere). No `INSURANCE_PREMIUM_UNPAID` notice or enabling tool. | Partially — no minting, but no specific rejection/recovery (CI-H). | source-verified |
| Ineligible collateral | `lienSaleGuard` returns `SALE_REQUIRES_LIEN_RELEASE` with `pay_off_lien`/`release_lien`; lot/price left unsold. | Yes. | source-verified |
| Missed notice | `rmaClaimTimeliness` → `late_72_hour_notice`/`after_dec10_hard_cutoff`; `cropClaimReadiness` → `late_notice`; tool code `INSURANCE_CLAIM_LATE`, later `INSURANCE_CLAIM_BLOCKED` + denial notice. | Yes — no indemnity, appeal path exists. | source-verified |
| Covenant breach | `checkLenderCovenants` posts waiver fee, spreads step-up, cure-by day 313; default after cure window. | Yes — recovery via fee/cure. | source-verified |
| Caller-forged price/rate/deadline | `ignoredArgs` echoes `aph`, `projectedPriceCents`, `premiumRate`, `subsidyPct`, appeal overrides; state/catalog authority used. | Yes — except deadline keys are silently ignored, not echoed (CI-G). | source-verified |
| Duplicate settlement | `settledYear === year` short-circuit; `preventedPlantingPaidKey`/claim keys; `INSURANCE_APPEAL_GRANTED` notice guard; duplicate filing → `ALREADY_FILED`. | Yes. | source-verified |
| Blocked sale | Lien guard, `LOT_REFUSED` (bushel-only/quality/disposal), `UNSUPPORTED_CROP`/`NON_BUSHEL_LOT_CODE`; enabling tools disclosed. | Yes. | source-verified |
| Cancel/renew call without `crop` | `VALIDATION_ERROR` at `/crop` from the unconditional required arg, even though the handler does not read `crop` for those actions. | Rejects safely but is a hidden prerequisite (CI-D). | source-verified |

## Open items

- **CI-D (Medium)**, **CI-G (Low)**, **CI-H (Low)** — see `findings-and-fixes.md`.
