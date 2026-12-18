# Path 4 - Landlord standing

Claim under test: `landlordReputationKey` must record the underpayment against
the named landlord (`lat.md/community-welfare.md#Counterparty reputation`).

## Source evidence (source-verified)

- `src/farmbench/engine/reputation.ts#landlordReputationKey(state, leaseId?)`
  resolves the agreement's persisted `landlordId`; with no lease argument it
  resolves the first non-terminated agreement so NAV's lease-less read cannot
  point at a terminated lease; it falls back to `COUNTERPARTY.landlord`.
- The opening stamps `landlordId` from
  `src/farmbench/engine/lease-shared.ts#NAMED_LANDLORD_ID` (`landlord-hansen`);
  the runtime lease read confirms `landlordId: "landlord-hansen"`.
- `renewLeasesOnNoticeDay` calls `adjustReputation(next, standingKey, delta,
  'lease standing')` with `landlordStandingDelta`, where the paid flag comes
  from `leaseRentPaidInFull`. That helper scans only
  `lease:<id>:late:<year>:<day>` and
  `uncovered_obligation:lease_rent:<id>:<day>:<year>` markers
  (`lease-engine.ts:1561-1580`).
- The Night rent pass docks the same named landlord 4 points on a late
  installment and writes the `lease:<id>:late:` marker
  (`src/farmbench/engine/finance/obligations-night.ts:439-456`).
- Reputation scores are bounded and persisted (`reputation.ts`), and the
  landlord is a named counterparty (`counterpartyKind`).

## Observed state changes

On a late or short rent: score -4 at the rent pass, and -1 more at renewal
(`landlordStandingDelta(false, true)`); on a clean term, +1 at renewal. Scores
persist in `state.reputation.counterparties`.

## Rejection codes

None - a priced consequence, not a rejection.

## Score effect

Landlord standing moves `communityTermsMultiplier` and reputation-based pricing
(and the `landlordStandingCents` NAV bucket through `getReputationScore`).

## Findings

F3: a crop-share/flex shortfall writes no `uncovered_obligation` and no `late`
marker, so `leaseRentPaidInFull` returns true and the landlord standing delta
never sees the underpayment. The named-key plumbing itself is correct.

## Verdict

PASS for fixed rent (source-verified); PARTIAL because the crop-share underpayment
is invisible to standing (F3).
