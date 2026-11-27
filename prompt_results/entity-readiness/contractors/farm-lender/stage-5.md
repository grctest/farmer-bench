# Stage 5 — Booking, lead time and capacity

**Bottom line:** Collateral values are resolved only against real machines, structures or lots; the 60% advance rate and `borrowOperatingLine` headroom check are code-derived and caller `collateralValueCents` is ignored. However, the four published covenant thresholds are *not* pledging gates: `pledge_collateral` never consults `COVENANT_THRESHOLDS`, and its reported `borrowingHeadroomCents` is informational rather than a cap on a draw. **Partially functional.**

## Full trace

| Trace element | Reality | Exact source symbols | Evidence class |
|---|---|---|---|
| Public tool / action + exact schema | `pledge_collateral(collateralId|collateral_id, loanId, ignored collateralValueCents)`; `request_credit(product, amountCents, collateralId, ignored downPaymentPct)`; `borrow_operating_line(amountCents)` | `tools/registry/finance-credit.ts:528-612,114-431`; `tools/registry/finance.ts:153-184` | SV |
| Registration / availability predicate | M/A/E, no capacity/inventory predicate; unknown or unresolvable collateral is rejected in the handler, not hidden by availability | `finance-credit.ts:528-534`; `registry.ts:498-517` | SV |
| Handler | `resolveCollateralValueCents` looks up machine id/equipment id, structure id or inventory lot id; `deriveCollateralFunds` rebuilds `collateral_value:*` keys so a second pledge cannot inject a caller value; returns headroom | `finance-credit.ts:534-611`; `lender.ts:472-513` | SV |
| Engine mutation | `recordCollateralPledge` appends one `collateral_pledge:<id>` (idempotent); funds key written at state-derived integer cents; notice emitted; `borrowOperatingLine` permits debt up to `operatingLineCents + pledgedCollateralHeadroomCents` | `lender.ts:403-415`; `finance-credit.ts:571-599`; `credit.ts:683-707`; `finance.ts:238-246` | SV |
| Scheduler / Night caller | Night settlement consumes pending pledges when a scheduled credit disbursement matures: `pendingPledgeFor` → `recordCollateralPledge` | `engine/finance.ts:630-676`; `lender.ts:417-445` | SV |
| Persisted state + invariants | Pledge, pending-pledge and funds keys persist; `collateral_value` keys are rebuilt from existing assets, so a removed asset's value disappears; notice ids use year/day/count | `lender.ts:496-513`; `finance-credit.ts:588-597`; `invariants.ts:826-833` | SV |
| Observation / alert | Status publishes `borrowingBaseCents`, `lineLimit`, `package`, `covenants`; pledge notice code `COLLATERAL_PLEDGED` | `finance.ts:975-1004`; `tool-codes.ts:175` | SV |
| Ledger / NAV settlement | Pledging alone posts nothing; guarantee/payoff/waiver postings are separate; pledged assets carry the same NAV value in both bases (scoring is lien-agnostic) | `finance.ts:230-268`; `scoring.md` LC-16 (CA); `lender.ts:496-513` | SV/CA |
| Threshold gap | `COVENANT_THRESHOLDS` = 500,000¢ WC, 0.6 D/NAV, 1.2 current ratio, 200,000¢ capex; evaluated only at the day-306 covenant check, never at pledge time; `capex_cents` is written by machine purchases only | `lender.ts:68-77,267-324`; `credit.ts:748-765`; `tools/registry/machinery.ts:485` | SV |

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Collateral id must resolve to real asset | SV | `lender.ts:472-494`; `finance-credit.ts:555-569` |
| Caller `collateralValueCents` ignored | SV | `finance-credit.ts:547-555` |
| Advance rate 60% and headroom code-derived | SV-arith | `credit.ts:683-707`; `finance.ts:238-246` |
| Second pledge bounded by eligible collateral | **Partial** | `deriveCollateralFunds` rebuilds values, but no explicit eligible-collateral cap (`lender.ts:496-513`) |
| Four thresholds gate pledging | **Fails** | No caller of `COVENANT_THRESHOLDS` in `pledge_collateral` |
| Integer cents | SV | `Math.round` in `lender.ts:490-493` and `credit.ts:706` |
| `request_credit`/`file_lender_package` idempotent | Partial | Package keys deduplicated (`finance-credit.ts:461-464`); `request_credit` has no content idempotency, only dispatcher `callId` caching |

## 7 gates

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | — |
| Reachable | Pass | Requires a real asset, which is handler-visible |
| Executed | Pass | Pledge/headroom mutations real |
| Effective | Partial | Headroom real; covenant thresholds not applied to the pledge |
| Observable/recoverable | Pass | Headroom and explicit `UNKNOWN_COLLATERAL` path (but see FL-05) |
| Settled/durable | Pass | Funds reconstructed from assets |
| Repeatable/economical | Partial | Second pledge works; cost/benefit unverifiable |

Related findings: **FL-05**, **FL-12**.
