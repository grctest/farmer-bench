# Verification — The Prairie Growers Co-op representative

## Evidence classes

- **source-verified**: re-derived from a direct read of current `src/farmbench` file and symbol (line numbers recorded).
- **committed-artifact / historical**: dated prior reports/golden artifacts; not proof of current behavior.
- **runtime-probed**: NOT USED. No dispatcher call, seed run, `bun test`, or live model provider was executed.

## Symbols read and resolved

- src/farmbench/catalog/data/community/neighbours.json#neighbour-coop; catalog/data/competitors/competitors.json#npc-prairie; catalog/data/markets/markets.json#coop_contract
- src/farmbench/engine/coop.ts#coopEquityValueCents, capitalCallCents, PATRONAGE_CASH_PCT, COOP_NEIGHBOUR_ID
- src/farmbench/engine/coop-system.ts#coopCapitalCallTerms, applyCoopCallDefault, settleDueCoopCapitalCalls
- src/farmbench/engine/community.ts#adjustNeighbourStanding, communityStandingBand; src/farmbench/engine/buyer-standing.ts#getBuyerStanding
- src/farmbench/engine/negotiation.ts#counterpartyKind; src/farmbench/engine/elevator.ts#buildSettlementTicket
- src/farmbench/tools/registry/community.ts#deliver_to_coop, communityToolEntries; tools/registry/finance.ts#join_coop, pay_coop_call
- src/farmbench/engine/observe.ts#buildObservation; src/farmbench/engine/tick.ts#runTick; src/farmbench/engine/scoring.ts#scoreFarmRun
- src/farmbench/engine/state/invariants.ts#coop equity and patronage guards

## Stale, absent, or contradicted claims

- `neighbour-coop` present exactly once with documented kind/distance/standing; `npc-prairie` is a separate competitor (no stale symbol).
- No runtime probe was run; no economic result claimed.

## Findings register

- CR-01 (Medium) — Co-op premium is gated by the buyer band, not the published neighbour band
- CR-02 (Medium) — Community authority defaults to owner when `actingAs` is omitted

## Commands deliberately not run

`bun test`, the full `lat check`/check chain, and any fixed-seed public-dispatcher probe (no operator authorization). Source arithmetic can establish a defect or impossibility, not a dispatcher success. No economic viability is inferred from seed 1 or the scripted reference.
