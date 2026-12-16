# Path 4 - Conflict posture

Claim under test: `counterpartyKind` and declared conflicts must remain visible
without leaking truth (`lat.md/information-programs.md#Professional
consultations`).

## Source evidence (source-verified)

- `counterpartyKind` (`src/farmbench/engine/negotiation.ts:32`) is a pure
  classifier over the id: coop buyer, `npc-` farm, buyer (elevator, staff,
  processor, feed mill, food hub, CSA), supplier, landlord (including the named
  landlord), labour (workers, contractor, vet, beekeeper), else `unknown`.
- The session persists `counterpartyKind` from the catalog profile at open, and
  `publicNegotiationSessions` publishes it. The named lessor is bound at
  opening (`lat.md/community-welfare.md#Counterparty reputation`), so a
  landlord negotiation reports `landlord` rather than `unknown`.
- `relationshipScore` and `relationshipFactor` are published. They move the
  reservation spread but not the identity of the counterparty.
- Advice-side conflicts (`conflictOfInterest`, `sellsRecommendation`) are
  published on advice observations (`lat.md/information-programs.md#Advice and
  rumours`), not smuggled into the negotiation session.

## Observed state changes

None beyond the session record itself.

## Rejection codes

`UNKNOWN_PROFILE` when no negotiation profile matches the counterparty kind.

## Score effect

None directly.

## Verdict

PASS (source-verified). Identity and relationship posture are disclosed; the
reservation stays hidden by the projection (but see path 5).
