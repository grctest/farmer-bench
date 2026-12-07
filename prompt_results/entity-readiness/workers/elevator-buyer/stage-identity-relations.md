# Stages 1-3: identity, relations, standing credential

## Evidence matrix

| Stage | Tool & schema | Registration | Handler | Mutation | Night | State/invariant | Observation | Source | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| 1 Identity | `get_reputation{counterpartyId}`, `get_community` | community, `*` | get_reputation | none | n/a | `COUNTERPARTY.elevator='elevator'`, `elevatorStaff='elevator-staff'` | `buyerStaff{id,name,shifts,standingKey,score,band}` | `reputation.ts:18-42`; `registry/community.ts:129-148,406-489` | source-verified |
| 1 Person ID | `spot_elevator.buyer_contact_id` | catalog | `buyerStaffView` | none | n/a | channel contact id | shows `"Local elevator spot buyer contact"` | `markets.json:36-37`; `buyer-standing.ts:23-36` | source-verified |
| 2 Relations | `sell_spot`, `settle_elevator`, negotiation `neg-buyer-standard` | markets/logistics/negotiation | sale handlers | reputation gain on sale | n/a | `reputation.counterparties.elevator` | score/band/multipliers | `buyer-standing.ts:100-145`; `reputation.ts:109-117` | source-verified |
| 3 Standing credential | same | same | `getBuyerStanding` | bounded clamp 0..100 | n/a | blends reputation + delivery standing + blacklist | `buyerStandingBlock` -> `BUYER_SUSPENDED` | `buyer-standing.ts:93-155`; `reputation.ts:205-253` | source-verified |

## Trace

- `COUNTERPARTY.elevator` is the reputation key; `spot_elevator.buyer_contact_id` is
  `elevator-staff`, and `buyerStandingKey` collapses `elevator-staff` onto `elevator` so reads and
  writes share one authority (`buyer-standing.ts:32-54`).
- There is a named contact id but **no person entity**: `buyerStaffView` synthesizes the display name
  `"<channel name> buyer contact"` from the channel (`registry/community.ts:137-147`). No catalog
  record carries a human name/identity - see ELE-M2.
- Standing is a bounded integer (`clampScore`, `reputation.ts:494-500`), blended with delivery-window
  standing and the blacklist (`buyer-standing.ts:100-145`). A blacklisted buyer gets
  `BUYER_SUSPENDED` (`buyer-standing.ts:148-155`).
- Price multiplier spans 0.95..1.05 and terms multiplier 0.9..1.1 across score 0..100
  (`reputation.ts:109-117`); callers never supply a score.
