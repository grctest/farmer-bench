# Verification — landlord Hansen (named lessor) (source-first re-audit)

## Evidence classes

- **source-verified**: direct reads of current `src/farmbench` with exact symbols/lines; used for all findings and stage claims.
- **committed-artifact / historical**: prior 2026-11-27 reports; not proof of current behavior.
- **runtime-probed**: NOT USED. No dispatcher run, seed run, `bun test`, or live model. No economic result claimed.

## Symbols read and resolved

- `catalog/data/community/landlords.json:4-8` (`landlord-hansen`, 40 acres); `engine/lease-shared.ts#NAMED_LANDLORD_ID`; `engine/scenario.ts:375,589-593`
- `engine/reputation.ts#COUNTERPARTY.landlord#DEFAULT_REPUTATION_SCORE#reputationBand#reputationPriceMultiplier#reputationTermsMultiplier#adjustReputation#recordCommunityReputation#landlordReputationKey`
- `engine/negotiation.ts#counterpartyKind` (`landlord` at `:51-56`); `tools/registry/advanced-systems.ts#open_negotiation` (`:383-385`)
- `engine/lease-engine.ts#applyLeaseClawback` (`:1311-1315`), `#renewLeasesOnNoticeDay`, `#renegotiateLeaseRent`; `tools/registry/community.ts#negotiate_lease` (`:1468`)
- `engine/finance/transfers-night.ts:317-323`; `engine/observe.ts#buildObservation`; `engine/tick.ts#runTick`
- `engine/ledger.ts#postLedgerEntry`; `engine/scoring.ts#scoreFarmRun` (`:426`); `engine/state/invariants.ts#assertStateInvariants`
- `tools/registry/community.ts#get_community#get_reputation#trade_with_neighbour`

## Stale, absent or contradicted claims

- LH-01/LH-02 and NB-01/02/03 re-verified present; none fixed.
- Confirmed correct: named lessor catalog row and `landlordId` stamp exist; `landlordReputationKey` resolves it for lease/NAV; `counterpartyKind` classifies it as landlord.
- No runtime probe; no economic viability inferred.

## Findings register

- LH-01 (High), LH-02 (Medium), NB-01 (Medium), NB-02 (Low), NB-03 (Low). **Now-fixed items: none.**

## Commands deliberately not run

`bun test`, the full `lat check`/check chain, and any fixed-seed public-dispatcher probe (no operator authorization).
