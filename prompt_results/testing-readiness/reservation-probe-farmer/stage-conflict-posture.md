# Stage: conflict posture

Information path: the counterparty identity and any declared conflict must stay
visible to the agent without exposing hidden truth.

Docs: `lat.md/tool-domains.md#Negotiation session redaction`,
`lat.md/information-programs.md#Professional consultations`.

## Source authorities

- `src/farmbench/engine/negotiation.ts#counterpartyKind` (`:31-66`) classifies a
  counterparty id as `coop_buyer`, `npc_farm`, `buyer`, `supplier`, `landlord`,
  `labour` or `unknown`, derived only from canonical ids.
- `createNegotiationSession` (`:317`) stores
  `counterpartyKind: input.profile.counterparty_kind` - the catalog profile's
  label, not the classifier's verdict on `counterpartyId`.
- `openNegotiationTool` (`advanced-systems.ts:419-440`): a buyer profile forces
  `counterpartyId` to `COUNTERPARTY.elevatorStaff`; other profiles keep a
  caller-supplied id (or default to the kind string). Standing is read from
  buyer standing or landlord reputation and returned as
  `standingSource`/`relationshipScore`/`resolvedReputationKey`.

## Verified behavior

- Identity and the standing source are disclosed at open; no reservation
  value is included.
- The published `counterpartyKind` can disagree with
  `counterpartyKind(counterpartyId)` when a caller supplies an id of another
  class to a non-buyer profile (e.g. profile `supplier`, id `COUNTERPARTY.workers`
  -> published `supplier`, classifier `labour`). No cash or hidden-threshold
  effect follows, because settlement reads `counterpartyId` for standing and
  `subjectKind` for direction. Recorded as F-34-2 (Low).
- `counterpartyKind` itself is authority-bound and is used on the co-op path
  (`tools/registry/community.ts:561`, `:864`); it is simply not consulted by the
  negotiation session writer.

Runtime: not re-probed.
