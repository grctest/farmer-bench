# Stage 3 - Rent and renegotiation

Source-only: no probe. Claims **source-verified**.

Symbols: `request_rent_renegotiation` / `decide_rent_renegotiation` (`src/farmbench/tools/registry/land-auctions.ts:683,789`), `leaseRentNight` (`src/farmbench/engine/finance/obligations-night.ts:353`), `payableLeaseInstallmentCents` (`lease-engine.ts`, line ~445), `renegotiateLeaseRent` (`lease-engine.ts:999`), `decideRentRenegotiationForState` (`lease-engine.ts:1880`), `expireRentRenegotiationsForState` (`lease-engine.ts:1863`).

| Check | Source-verified behaviour |
| --- | --- |
| Installment days | `LEASE_INSTALLMENT_DAYS = [1, 215]`; `leaseRentNight` posts only when `clock.day` equals one of them. |
| Structures | `payableLeaseInstallmentCents` returns 0 for `flex` and `crop_share` (settled through the scheduled share path) and 0 when terminated; fixed and grazing leases pay installments. |
| Shortfall | Cash shortfall docks the landlord -4 standing once per lease/day, posts the covered part to `rent`/`cash`, and the remainder to `accounts_payable` via `postUncoveredObligation` with a day-scoped marker, so the day-215 posting is not suppressed by a day-1 shortfall. Each posting is once-keyed. |
| Missed installment | A lease created **after** day 1 (or after day 215) never pays the elapsed installment: the Night pass only acts on the exact day, and `get_lease_status.upcomingRent` marks only installments with `day >= clock.day` as unpaid. There is no proration or catch-up. |
| Renegotiation request | Owner-only; validates the lease; the proposed rent is caller-supplied but clamped by `renegotiateLeaseRent` to 90%-110% of an engine fair rent derived from commodity cycle and landlord standing; a pending request records a 14-day deadline. No guard against a second pending request for the same lease. |
| Decision | `accept` applies the engine-priced rent to both installments and the parcel (`withLeaseAnnualRent`), moves landlord standing +1; `refuse` moves it -2; `expired`/already-decided requests are rejected. No per-lease/year cap on decisions. |
| Improvement compensation | `leaseImprovementCompensationCents` is advisory only, published by `terminate_lease`; no cash posts. |

Evidence matrix: Exposed pass, Reachable pass, Executed pass, Effective pass, Observable partial (pending requests not listed in status), Settled pass (once-keyed rent and AP), Repeatable pass.

Stage verdict: **partially functional**. FL-1 (missed installment) is a High economic gap; FL-2 (stacked renegotiations) is a Medium exploit; FL-3 is the residual id risk.
