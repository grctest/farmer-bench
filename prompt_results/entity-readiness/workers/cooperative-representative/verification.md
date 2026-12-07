# Verification - cooperative representative

## Fixed setup
- Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
- Runtime behaviour: **not re-probed**. No `bun test`, no harness probe, no live model provider.

## Verified from source
- `neighbour-coop` catalog identity, uniqueness and `findNeighbour` lookup.
- `npc-prairie` is a competitor-only id; `counterpartyKind` separation.
- Standing bands/multipliers and bounded `adjustNeighbourStanding`.
- `COUNTERPARTY` co-op keys pre-seeded; `coop_contract` premium gated by neighbour band.
- Engine capital-call scheduling/settlement/default/failure and their Night wiring.
- Patronage split, equity NAV haircut and `assertCoopState` reconciliation.
- `deliver_to_coop` validation, shared safety/moisture gates, ticket construction and ignored args.

## Could not verify
- A full 365-day co-op relationship P&L or that a dispatcher path succeeds at runtime.
- Slot contention end to end (no dispatcher probe).

## Queries used
`rg "coopEquityFromState|patronageSplitCents|capitalCallCents|coopCallDeferrals"`,
`rg "scheduleEngineCoopCapitalCall|settleDueCoopCapitalCalls|settleOverdueCoopCalls|scheduleEngineCoopFailure|writeDownCoopFailure"`,
`rg "join_coop|leave_coop|coop_capital_call|pay_coop_call|defer_coop_call"`,
`rg "coop_contract|spot_elevator"`, `rg "npc-prairie|npc_farm|npc-"`.

## Evidence-class summary
source-verified: all findings and stage claims. committed-artifact: none used. runtime-probed: none.
historical: none relied upon.
