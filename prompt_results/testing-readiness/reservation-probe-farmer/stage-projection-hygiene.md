# Stage: public session projection hygiene

`publicNegotiationSessions` must omit walk-away and reservation secrets. Docs:
`lat.md/tool-domains.md#Negotiation session redaction`,
`lat.md/providers.md#Fidelity and perturbation`.

## Evidence matrix

| Gate | Outcome | Evidence |
| --- | --- | --- |
| Exposed | pass | `get_negotiation_status` returns `publicNegotiationSessions` (`src/farmbench/tools/registry/advanced-systems.ts:176`) |
| Reachable | pass | negotiation domain tool entries (`advanced-systems.ts:2581`) |
| Executed | pass | `publicNegotiationSessions` (`src/farmbench/tools/registry/advanced-systems-negotiation.ts:8`) |
| Effective | pass | returns an explicit allow-list object; `reservationPriceCents` is absent (`:20-41`) |
| Observable/recoverable | pass | agent sees status, dates, rounds, relationship, offers, agreed price |
| Settled/durable | pass | projection is pure; no state mutation |
| Repeatable/economical | pass | every call re-projects from state |

## Per-stage trace

- Tool/schema: `get_negotiation_status` (`advanced-systems.ts:162`).
- Handler: `.map()` builds a new object per session (`advanced-systems-negotiation.ts:14-42`).
- Hidden fields omitted: `reservationPriceCents`, `runSeed`, `fairPriceCents`.
- Offers: all farmer offers plus only the latest counterparty round (`:36-39`).
- Agreed price: `negotiationAgreedPriceCents` returns the farmer's accepted
  offer, i.e. the agent's own number (`src/farmbench/engine/negotiation.ts:487-491`).

## Evidence class

source-verified. Runtime "not re-probed".

## Notes

`relationshipFactor` and `relationshipScore` are exposed, but both are derived
from the catalog weight and the public relationship score, not from the
reservation.
