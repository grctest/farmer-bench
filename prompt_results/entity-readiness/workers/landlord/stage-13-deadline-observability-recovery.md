# Stage 13 - Deadline observability and negotiation recovery

Stage verdict: **Fully functional** technically.

Notice and renewal dates and the 14-day offer expiry are persisted, observable and recoverable, and the 35% relationship weight with the 8% reservation spread produces a bounded outcome.

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| Notice / renewal date | `LEASE_NOTICE_DAY` on every lease (lease-engine.ts:267-268); `leaseNoticeSchedule`/`leaseNoticeRequiredDay` (393-420); renewal runs on that day (1583-1650). |
| Missed-deadline code | Renewal notice names the uplift and `request_rent_renegotiation` (lease-engine.ts:354-361, 1630-1640); tools report `RENT_RENEGOTIATION_*` notices (land-auctions.ts:836-858). |
| Offer expiry | Profile `expiry_days: 14`; `reopen_negotiation` recovers (registry/leases.ts:700-760). |
| Rent request expiry | `rentRenegotiationDeadline` + Night `expireRentRenegotiations` (lease-engine.ts:1075-1090, 1812-1846). |
| Bounded outcome | Concessions 1% initial + 1%/round over 5 rounds, reservation spread 8%, relationship weight 35% (profiles.json:35-46; negotiation.ts). |
| Unanswered rent call | Payable in NAV, overdue penalty and owner distress; `pay_payroll`-style settlement via finance, `borrow_operating_line` enabling. |

## Findings

None.
