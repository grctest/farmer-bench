# Findings and fixes — the negotiated-sale-and-lease marketer farmer (renewed analysis, 2026-11-30 current-source trace)

Audit control: seed **1** (recorded, **not executed**); ruleset `standard`; opening scenario `standard`; horizon 365 days / 1460 ticks. No runtime provider, dispatcher probe, or `bun test` run. All claims **source-verified** against current `src/farmbench`; catalog/reference artifacts are labelled **committed-artifact**. Regression scenarios are proposed, not executed. No fix was applied.

## Resolved since the prior audit

- **Resolved:** reservation redaction centralized in `publicNegotiationSessions`; Night expiry sweep wired (`negotiation.ts#expireNegotiationSessions` ← `financial-lifecycle.ts:211`); caller-forged fair price/standing/price/reserve ignored.

## Still open

### F108-01 — Medium — concessions never update persisted relationship

**source-verified.** `negotiationRelationshipFactor` (`engine/negotiation.ts:162`) is computed once in `createNegotiationSession` and stored; `submitNegotiationOffer` appends offers but never writes `relationshipScore`/`relationshipFactor` (no post-open write, verified). Counterquote convergence comes only from round progress, so a conceding counterparty does not improve terms across rounds.

**Fix (exact symbol):** on each conceded round update persisted `relationshipScore` by a bounded catalog-derived increment and recompute `relationshipFactor` in `src/farmbench/engine/negotiation.ts#submitNegotiationOffer`.

**Positive regression:** two sessions with identical seed/fair price where one concedes; assert the conceding session's later counterquote is closer to the farmer's price; **Negative regression:** no concession; assert factor/score unchanged and counterquotes follow the published round curve.

