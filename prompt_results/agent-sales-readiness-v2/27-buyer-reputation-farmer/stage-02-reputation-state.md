# Stage 2: Reputation state

**Auditor question.** Check COUNTERPARTY; are scores real state that the agent can observe and change?

## Design claim

Scores must be persisted and mutable through settled sales and defaults.

## Source-verified evidence

`engine/reputation.ts#COUNTERPARTY` (`:18-45`) defines the ids (elevator, processor, contractor, vet, regulator, etc.); `engine/scenario.ts:590` seeds every id. `recordSaleReputation` (`:246-252`) adds +1/+2 on settled revenue; `adjustReputation` (`:200+`) mutates persisted `state.reputation.counterparties` and is called by `recordDefaultReputation` (`:255-266`), `recordViolationReputation` (`:271+`), consultation and coop paths. `get_reputation` is dispatcher-exposed.

## Runtime / artifact evidence

Source-verified; no mutation was dispatcher-observed in the seed-1 year.

## Verdict

**WORKS — real persisted state with writers and readers.**

## Fix

None.

