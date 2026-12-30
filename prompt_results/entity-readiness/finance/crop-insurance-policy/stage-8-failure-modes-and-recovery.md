# Failure modes and recovery

## Scope

Enumerate insufficient cash, ineligible collateral, a missed notice, a covenant breach, a caller-forged price, a duplicate settlement and a blocked sale; verify each rejection is specific, non-destructive and recoverable without minting cash.

## Stage verdict

**Partially functional (source-verified; runtime not probed).**

Most refusals are specific and state-preserving. The appeal recovery for a day-365 denial is unreachable (CI-05), the 72-hour notice can be satisfied by an unevidenced caller loss day (CI-11), and caller premium/deadline keys are silently ignored (CI-09).

## Failure-mode matrix

| Failure mode | Public tool / source | Result | State / recovery | Evidence class |
|---|---|---|---|---|
| Insufficient cash for premium | `insuranceBillingNight` (Night, not a tool refusal) | No refusal: balanced posting allows cash to go negative, which then feeds overdraft/insolvency mechanics | Agent can repay/borrow via `repay_operating_line`/`request_credit`; the premium is non-refundable | source-verified |
| Ineligible collateral | n/a for crop insurance | Crop insurance is unsecured; `lienSaleGuard` does not gate policies or payouts | No collateral recovery needed | source-verified |
| Missed sales-closing enrollment | `enroll_insurance` | `DEADLINE_PASSED` with currentDay and salesClosingDay | State unchanged; no later enrollment that year | source-verified |
| Missed acreage report / proof of loss | `report_crop_loss` | `MISSING_DOCUMENT` (reason only; no enabling tool, CI-15) | State unchanged; file report/document then retry | source-verified |
| Missed 72-hour notice | `report_crop_loss` returns `INSURANCE_CLAIM_LATE`, records `claimNoticeMet=false`, later `insuranceSettlementNight` emits `INSURANCE_CLAIM_BLOCKED`/`INSURANCE_CLAIM_DENIED` | Non-destructive; appeal should be the remedy, but it is unreachable after year rollover (CI-05) | No appeal recovery in practice; no cash minted | source-verified |
| Caller-forged price / premium / factor | `enroll_insurance` ignores rate/aph/etc. and echoes four keys; `premiumCents`/deadline keys are silently ignored (CI-09); `claim_prevented_planting` echoes `guaranteeCentsPerAcre`/`factor` | Derived values win; no caller value can move cents | Ignored args should be checked by the agent; not a money mint | source-verified |
| Caller-forged loss day | `report_crop_loss` uses caller `lossDay` when no harvest record (CI-11) | Accepted claim field; settlement later blocks unless noticeMet true | Early claim can satisfy notice; recover by reporting evidence in future runs | source-verified |
| Duplicate enrollment | `enroll_insurance` | `ALREADY_FILED` with existing policy id (and cancel enablingArgs) | State unchanged; cancel then retry | source-verified |
| Duplicate claim | `report_crop_loss` | `ALREADY_FILED` for a current-year claim | State unchanged; no second payout | source-verified |
| Duplicate prevention-planting claim | `claim_prevented_planting` | `ALREADY_FILED` on same policy/event/year; settlement dedupes `pp_paid:` | State unchanged; no second payout | source-verified |
| Duplicate settlement | `insuranceSettlementNight` `settledYear`/`settledCropYears`; `settleDuePreventedPlanting` paid marker | Second attempt skipped then notice | Non-destructive; no duplicate cash | source-verified |
| Covenant breach | `checkLenderCovenants` | Waiver fee, breach markers, `COVENANT_WAIVER`, then `COVENANT_DEFAULT` after cure window | `enroll_insurance` before the next check cures `insurance_maintained`; fee already paid | source-verified |
| Blocked sale from pledged lot | `lienSaleGuard` on sale paths | `SALE_REQUIRES_LIEN_RELEASE` with `pay_off_lien`/`release_lien` | Unrelated to insurance payout; the insurance indemnity is still paid | source-verified |
| Blocked insurance outlet lot | `report_crop_loss` with `lotId` | `LOT_REFUSED` with disposal/enabling info | Provide an allowed lot or remove `lotId`; non-destructive | source-verified |
| Coverage void (missed compliance filings) | `insuranceSettlementNight` / `coverageVoidForFilings` | Settles 0, emits `INSURANCE_COVERAGE_VOID` and denial notice | Appeal (if reachable) or next-year filing | source-verified |
| Denied claim appeal | `appeal_insurance_denial` | `APPEAL_DENIED` (`no_denial`, `late`, `insufficient_evidence`, `already_appealed`) or `OK` | After day-365 denial the lookup fails across year boundary (CI-05) | source-verified |
| Fraud finding | `insuranceSettlementNight` | `INSURANCE_FRAUD`; 25%-of-premium fine; cash + payable split; no indemnity | Non-destructive; fine can be paid; no standing memory (CI-08) | source-verified |

## Complete trace

- **Public tools/actions and schemas:** `enroll_insurance`, `report_crop_loss`, `claim_prevented_planting`, `appeal_insurance_denial` (all `M/A/E`); `get_insurance_status` (`*`). See stage 1 for schema details and CI-07/CI-09.
- **Registration and availability predicate:** single entries; phase-gated only; no hidden prerequisites beyond `UNKNOWN_POLICY` handler checks.
- **Handlers:** `src/farmbench/tools/registry/insurance.ts` — each failure branch returns the original state and a specific `code`; only `report_crop_loss` mutates state on the late-notice path (as designed).
- **Engine mutation:** settlement creates notices, stamps `settledYear`, posts fines/indemnities through `postLedgerEntry`; appeal posts `cash`/`other_income` only on an overturned denial; prevented-planting dedupe markers live in `programsState.funds`.
- **Scheduler/Night caller:** `finance-system.ts#createFinanceSystem` → billing/settlement; `lending-night.ts#settlementSweepsNight` → PP settlement and covenants.
- **Persisted state and invariants:** `assertInsuranceState` blocks illegal claim/date/money combinations; `assertLedgerBalanced` catches any unbalanced posting; `applyEffects`/`postLedgerEntry` prevent mint-by-forgetting.
- **Observation / alert:** each failure has a notice code mapped to an enabling tool where one exists (`INSURANCE_CLAIM_BLOCKED`/`INSURANCE_CLAIM_DENIED` → `appeal_insurance_denial`; `SALE_REQUIRES_LIEN_RELEASE` → `release_lien`; `INSURANCE_PREMIUM_DUE` etc.); CI-15 is the missing-document gap.
- **Ledger / NAV settlement:** fines, premiums and indemnities are balanced; denied/void/fraud claims settle at 0; duplicate paths do not post twice.
- **Evidence class:** source-verified; no runtime probe.

## Stage findings

- **CI-05 (High):** the only denial writer is the day-365 Night; the appeal lookup is year-scoped, so the 60-day appeal is unreachable afterwards.
- **CI-11 (Medium):** an unevidenced caller `lossDay` can satisfy the 72-hour notice.
- **CI-09 (Medium):** caller `premiumCents` and deadline fields are silently ignored.
- **CI-15 (Low):** `MISSING_DOCUMENT` lacks an enabling tool.

