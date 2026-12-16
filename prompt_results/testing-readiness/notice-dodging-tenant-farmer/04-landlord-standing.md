# Path 4 - Landlord standing

Claim under test: `landlordReputationKey` must record an underpayment against
the named landlord (`lat.md/community-welfare.md#Counterparty reputation`).

## Source evidence (source-verified)

- `landlordReputationKey(state, leaseId?)` (`src/farmbench/engine/reputation.ts`)
  resolves the lease's persisted `landlordId`, falling back to the named lessor
  or `COUNTERPARTY.landlord`; NAV's lease-less call resolves the first active
  agreement so the priced bucket cannot read a terminated lease.
- The opening stamps `landlordId` from `lease-shared.ts#NAMED_LANDLORD_ID`
  (`lat.md/community-welfare.md#Counterparty reputation`).
- `renewLeasesOnNoticeDay` calls `adjustReputation(next, standingKey, delta,
  'lease standing')` where `landlordStandingDelta` depends on whether rent was
  paid in full (`leaseRentPaidInFull` scans `lease:<id>:late:` and
  `uncovered_obligation:lease_rent:<id>:<day>:<year>` markers).
- Counterparty scores are bounded and persisted (`reputation.ts`), and
  `counterpartyKind` classifies the named landlord.

## Observed state changes

On a late/unpaid rent term: a negative reputation delta on the landlord key at
renewal; otherwise a positive/neutral one. Scores persist in state.

## Rejection codes

None - this is a priced consequence, not a rejection.

## Score effect

Landlord standing moves `communityTermsMultiplier` and reputation-based pricing.

## Verdict

PASS for fixed rent (source-verified), but a crop-share shortfall writes no
`uncovered_obligation` marker, so it is invisible to this standing delta (see
finding F1).
