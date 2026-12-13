# Stage 7 - Profit and repeatability

Source-only: no fixed-seed 365-day run was authorised. Claims **source-verified**; the economic result is source arithmetic, not a measured run.

| Gate | Verdict | Evidence |
| --- | --- | --- |
| Exposed | Pass | Lease tools registered once; no shadow entries found. |
| Reachable | Pass | Leases domain always active; opening lease exists. |
| Executed | Pass | Night passes `leaseRentNight` and `settleDueCropShare`/`renewLeasesOnNoticeDay` are wired into the finance composer and lending tail. |
| Effective | Partial | Terms, notices, shares and renegotiation change state; the missed-installment gap lets a mid-year lease avoid rent. |
| Observable | Partial | Status omits pending renegotiations; payable wall misstates share amounts. |
| Settled | Pass | Rent, AP shortfalls and share splits are once-keyed and balanced. |
| Repeatable | Pass | Renewal on day 185, immediate termination, re-leasing after termination. |
| Economical | Not established | No seed run; FL-1 gives a one-year rent avoidance that dominates any real lease strategy. |

## One-cycle arithmetic (source-derived)

- A lease created on day 216 pays nothing until day 1 of the next year while occupying the field for ~150 days (FL-1).
- With notice given on day 185, the term ends at renewal and the tenant pays both installments of the closing year; a missed notice renews at +5% rent.
- A crop-share settlement on a 1,000-bushel lot at the engine quote pays the landlord half of the gross and leaves the tenant the other half - balanced, no mint (verified from `settleDueCropShare`).
- Renegotiation stacking (FL-2) can move landlord standing +1 per accepted request with no annual cap; 50 accepts reach the standing cap.

## Technical support vs economic viability

- Technical support: **partial** (FL-1, FL-2, FL-5 material; notice/renewal and share settlement solid).
- Economic viability: **unknown / not established**. The only large positive margin found is the FL-1 rent avoidance, which is a bug and must be fixed before any viability claim.
