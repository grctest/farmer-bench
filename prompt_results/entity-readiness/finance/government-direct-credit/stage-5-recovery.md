# Stage 5 — Recovery

**Requirement:** a caller-forged denial prefix or a second application cannot create a second
loan or free cash.

**Outcome:** Partially functional (`source-verified`, not runtime-probed).

## End-to-end trace

| Layer | Symbol | Observed behaviour | Evidence |
|---|---|---|---|
| Public tool | `request_credit` (`src/farmbench/tools/registry/finance-credit.ts:239`) | Refuses when a pending disbursement exists for the product (274) and when the per-year marker `credit_request:<product>:<yearIndex>` is present (294-309); both return `DUPLICATE_CREDIT_REQUEST` with `enablingTool: get_credit_status` | source-verified |
| Pending guard | `hasPendingCreditDisbursement` (`src/farmbench/engine/credit.ts:1031`) | True for any scheduled item with `kind === credit_disbursement` and `productId === product` | source-verified |
| Per-year guard | handler writes `credit_request:<product>:<yearIndex>` into `programsState.applications` on approval (`finance-credit.ts:666-676`) | Persists after the scheduled item is removed at settlement, so a second request in the same crop year is refused | source-verified |
| Forged denial | `record_credit_denial` (`finance-credit.ts:914`) → `UNVERIFIED_DENIAL_CLAIM_PREFIX` (`credit.ts:856`) | Writes `unverified_denial_claim:<product>` and returns `ADVISORY_ONLY`; `commercialDenialOnRecord` (`credit.ts:929`) matches only `commercial_denial:` | source-verified |
| Authoritative denial | handler denial branch (`finance-credit.ts:433-443`) | Only `request_credit` writes `commercial_denial:<product>` for commercial products on an adverse decision | source-verified |
| Duplicate loan record | `issueTermLoan` (`src/farmbench/engine/finance.ts:503-505`) | Throws `term loan <id> already exists` | source-verified |
| Ledger | `issueTermLoan` posting | Cash debit offset by `term_loan` credit; NAV subtracts the liability, so no free cash | source-verified |
| Observation | denial response (`finance-credit.ts:459-477`) | `code: 'CREDIT_DENIED'`, `reason`, `enablingTool`, `denialOnRecord`, `advisoryOnly`, `availabilityReason` | source-verified |

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Second request while a disbursement is pending | Refused — `DUPLICATE_CREDIT_REQUEST` | source-verified |
| Second request in the same year after settlement | Refused — `credit_request:<product>:<year>` marker persists | source-verified |
| Caller-forged denial unlocks the direct product | No — `unverified_denial_claim:` is non-authoritative | source-verified |
| A second loan can be minted from a duplicate id | No — `issueTermLoan` throws on duplicate id | source-verified |
| Free cash from the direct disbursement | No — cash and term_loan liability move together; NAV unchanged | source-verified |
| A second federal product in the same year | Not blocked — `government_direct` and `government_guaranteed` are separate product keys, and the guaranteed product is ungated (GDC-01) | source-verified |
| Recovery of the denial gate | Partial — the gate is per product/per year only | source-verified |

## Determination

**Partially functional.** Duplicate prevention and forged-denial rejection are sound for the
`government_direct` product. Recovery is undermined by GDC-01: because `government_guaranteed`
is not gated, an agent denied the direct product can obtain guaranteed credit in a single
follow-up call without any commercial denial, farm plan or cash-flow projection.

