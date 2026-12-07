# Stage: conflict posture without truth leak

`counterpartyKind` and declared conflicts must stay visible without leaking
the reservation. Docs:
`lat.md/information-programs.md#Professional consultations`,
`lat.md/tool-domains.md#Negotiation session redaction`.

## Evidence matrix

| Gate | Outcome | Evidence |
| --- | --- | --- |
| Exposed | pass | `counterpartyId`/`counterpartyKind` in public view (`advanced-systems-negotiation.ts:22-23`) |
| Reachable | pass | `get_negotiation_status` |
| Executed | pass | kind persisted from the catalog profile at open (`negotiation.ts:317`) |
| Effective | pass | a state-derived classifier exists (`negotiation.ts:31`), so unknown ids stay `unknown` |
| Observable/recoverable | pass | agent sees kind and relationship standing |
| Settled/durable | pass | persisted on the session |
| Repeatable/economical | pass | no truth field exposed |

## Per-stage trace

- `counterpartyKind(counterpartyId)` classifies coop/NPC/buyer/supplier/
  landlord/labour from canonical ids (`negotiation.ts:31-66`).
- Buyer profiles address the elevator-staff contact so standing matches the
  elevator sale outlet (`advanced-systems.ts:389-399`).
- Landlord standing uses the landlord reputation key (`:400-410`).
- Nothing in this path reads or emits `reservationPriceCents`.

## Evidence class

source-verified. Runtime "not re-probed".
