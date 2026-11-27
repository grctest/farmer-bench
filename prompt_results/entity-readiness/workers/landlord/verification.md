# Verification — The landlord (counterparty audit)

## Evidence classes

- **source-verified**: re-derived from a direct read of current `src/farmbench` file and symbol (line numbers recorded).
- **committed-artifact / historical**: dated prior reports/golden artifacts; not proof of current behavior.
- **runtime-probed**: NOT USED. No dispatcher call, seed run, `bun test`, or live model provider was executed.

## Symbols read and resolved

- src/farmbench/engine/reputation.ts#COUNTERPARTY, adjustReputation, landlordReputationKey, recordCommunityReputation
- src/farmbench/engine/negotiation.ts#counterpartyKind, createNegotiationSession, submitNegotiationOffer, expireNegotiationSessions
- src/farmbench/tools/registry/advanced-systems.ts#openNegotiationTool, negotiationToolEntries
- src/farmbench/catalog/data/community/landlords.json; catalog/data/negotiation/profiles.json#neg-landlord-standard
- src/farmbench/engine/lease-engine.ts#leaseRentDueToday, renewLeasesOnNoticeDay, decideRentRenegotiationForState, applyLeaseClawback
- src/farmbench/engine/finance/transfers-night.ts#breach trigger; src/farmbench/engine/tick.ts#runTick
- src/farmbench/engine/ledger.ts#postLedgerEntry; src/farmbench/engine/scoring.ts#scoreFarmRun; src/farmbench/engine/state/invariants.ts

## Stale, absent, or contradicted claims

- Stale prompt premise: no named landlord ID — contradicted by `landlords.json` and `scenario.ts:375` (LD-02).
- Stale module header: `engine/reputation.ts:7` says reputation is not valued into NAV while `scoring.ts:426` prices landlord standing (LD-05).
- No missing source symbol was invented; no runtime probe was run.

## Findings register

- LD-01 (High) — Landlord negotiation standing uses a different key from leases and NAV
- LD-02 (Medium) — Prompt premise "no named landlord ID" is stale
- LD-03 (Medium) — Clawback is capped by current cash and uses a coarse breach proxy
- LD-04 (Medium) — Negotiation expiry is published but a lapsed session has no reopen
- LD-05 (Low) — `engine/reputation.ts` header claims reputation is never valued into NAV

## Commands deliberately not run

`bun test`, the full `lat check`/check chain, and any fixed-seed public-dispatcher probe (no operator authorization). Source arithmetic can establish a defect or impossibility, not a dispatcher success. No economic viability is inferred from seed 1 or the scripted reference.
