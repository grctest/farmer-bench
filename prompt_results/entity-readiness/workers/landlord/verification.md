# Verification — The landlord stakeholder (source-first re-audit)

## Evidence classes

- **source-verified**: re-derived by direct reads of current `src/farmbench` files and exact symbols (line numbers below). All findings and stage claims use this class.
- **committed-artifact / historical**: the prior 2026-11-27 reports in this folder; used only to locate candidate probes, never to establish current status.
- **runtime-probed**: NOT USED. No dispatcher call, seed run, `bun test`, or live model provider. Economic viability is not inferred from seed 1 or the scripted reference.

## Symbols read and resolved

- `catalog/data/community/landlords.json`, `catalog/community.ts#loadCommunityCatalog`, `engine/lease-shared.ts#NAMED_LANDLORD_ID`, `engine/scenario.ts:375,589-593`
- `engine/reputation.ts#COUNTERPARTY`, `#DEFAULT_REPUTATION_SCORE`, `#landlordReputationKey`, `#adjustReputation`, `#recordCommunityReputation`, `#reputationBand`, header line 7
- `engine/negotiation.ts#counterpartyKind`, `#createNegotiationSession`, `#submitNegotiationOffer`, `#expireNegotiationSession`, `#negotiationRelationshipFactor`
- `tools/registry/advanced-systems.ts#negotiationToolEntries`, `#open_negotiation` (`:378-385`), `#make_negotiation_offer`, `#settle_negotiated_sale`; `advanced-systems-negotiation.ts#publicNegotiationSessions`
- `tools/registry/community.ts#negotiate_lease` (`:1468`), `#get_reputation`, `#get_community`
- `engine/lease-engine.ts#applyLeaseClawback` (`:1311-1315`), `#renegoti...` (`:900-975`), `#renewLeasesOnNoticeDay`; `engine/finance/transfers-night.ts:310-323`
- `engine/observe.ts#buildObservation`, `engine/tick.ts#runTick`, `engine/financial-lifecycle.ts:211`, `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#scoreFarmRun` (`:259,400-428`), `engine/state/invariants.ts#assertStateInvariants`
- `tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#availableToolsForState`, `#exportToolSchemas`; `catalog/data/negotiation/profiles.json` (`neg-landlord-standard` 5 rounds, 1%/1%, 35%, 8%, 14 days)

## Stale, absent or contradicted claims

- LD-01/02/03/04/05 re-verified as present in current source; none fixed.
- Confirmed correct: named lessor `landlord-hansen` exists (LD-02 is prompt staleness); `counterpartyKind` classifies both landlord keys; `neg-landlord-standard` profile values match the prompt; negotiation/lease tools are registered and provider-visible.
- No runtime probe was run; no economic result claimed.

## Findings register

- LD-01 (High), LD-02 (Medium), LD-03 (Medium), LD-04 (Medium), LD-05 (Low). **Now-fixed items: none.**

## Commands deliberately not run

`bun test`, the full `lat check`/check chain, and any fixed-seed public-dispatcher probe (no operator authorization). Source arithmetic can establish a defect, not a dispatcher success.
