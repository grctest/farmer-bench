# Stage 2 - Best and worst relations and lease assignment

Stage verdict: **Fully functional** technically.

Standing moves renewal terms and renegotiation discounts, the negotiation path is exposed, and a poor relationship gets worse rent or no discount rather than the same deal.

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| Standing -> renewal rent | [[src/farmbench/engine/lease-engine.ts#leaseRentMultiplier]] (695-704) from the landlord score; `leaseRenewalTerms` (705-731) consumed by `renewLeasesOnNoticeDay` (1583-1650). |
| Standing -> renegotiation | `negotiate_lease` discount `min(5, (score-60)/5)%` when score >= 65, else 0 (registry/community.ts:1700-1715). |
| Standing -> negotiation | `relationship_weight_pct: 35` shifts the concession schedule (profiles.json:33-46; negotiation.ts). |
| Negotiation path exposed | `negotiationToolEntries` with `open_negotiation`, `make_negotiation_offer` (advanced-systems.ts:359-590). |
| Profile selected | By `counterparty_kind === 'landlord'` or explicit `neg-landlord-standard` (advanced-systems.ts:370-380; profiles.json:35). |
| Worst case | Late rent / missed notice: 5% uplift on rollover (MISSED_NOTICE_RENT_UPLIFT_PCT, lease-engine.ts:361, 1630-1636) and standing loss (`landlordStandingDelta`, 1637-1643). |

## Findings

None.
