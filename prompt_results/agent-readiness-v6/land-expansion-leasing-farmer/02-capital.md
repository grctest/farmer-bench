# 2 Capital / credit — Partially functional (source-verified); alias duplication Low

| Tool | Evidence |
|---|---|
| `request_credit` (finance-credit.ts:156) | published products only (equipment_term, government_*, storage_facility, dealer_financing, supplier_credit; operating_line→borrow_operating_line, emergency→request_emergency_micro); underwriting `engine/credit.ts:creditDecision:259`, rate `creditRateBps:769` — caller rating/price not an input to decision (state-derived) |
| `borrow_operating_line` (finance.ts:322) | `engine/finance.ts:borrowOperatingLine:273`; disbursement scheduled, Night-serviced |
| `request_emergency_micro` (finance.ts:464) | distress gate `credit.ts:emergencyMicroDistressReason:142` (new symbol verified) |
| `pledge_collateral` (finance-credit.ts:747) + alias `record_collateral_pledge` (:1339) | borrowing base `engine/lender.ts:borrowingBaseFromState:308`; warehouse receipt `recordWarehouseReceipt:169/hasWarehouseReceipt:161` (new, verified) |
| `release_lien` (:863) + alias `record_lien_release` (:1351) | payoff-gated; `lienSaleGuard` (lender.ts:815) blocks collateral sales with SALE_REQUIRES_LIEN_RELEASE + enablingTools pay_off_lien/release_lien at all traced outlets |
| `file_lender_package` (:570) | package filing; caller-claimed denial recorded as provenance only — authoritative denials only from adverse request_credit (description :709) |
| Term loans | `finance.ts:issueTermLoan:413`, `serviceDueTermLoans:596` |
| Covenants | `lender.ts:checkLenderCovenants:972`; Night `finance/lending-night.ts:covenantsNight:162` in fixed order (stage 7) |

Denial recovery: enablingTool hints to get_credit_status/request_credit
traced. Processing lag/disburse → Night: interestAccrualNight +
settlementSweepsNight (lending-night.ts:71,119) called from
`finance-system.ts:createFinanceSystem:196-197`.

Finding: pledge/release each registered twice (canonical + alias sharing
handler via creditAliasInvoke) — intentional aliases, Low (F11-02), same
pattern class as F11-01.
