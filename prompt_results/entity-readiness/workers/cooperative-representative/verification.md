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

## Enhancement pass

Re-verified source-first against the current tree with read/grep/glob only (no harness, no
dispatcher probe, no `bun test`, no lat CLI).

- Confirmed: COOP-M1 (`tools/registry/community.ts:617-651,783-786`), COOP-M2 (`:710,834`;
  `engine/elevator.ts:1252-1292`), COOP-L1 (`:127,665-667,836`).
- Invalidated: COOP-L2 - `pay_coop_call` and `coop_capital_call` serve different obligation states
  (defaulted debt marker vs deferred scheduled call), and the default notice and alert already agree.
- New: NEW-01 - stale `coop` snapshot in `settleDueCoopCapitalCalls` (`coop-system.ts:341-462`)
  can desynchronize `coop.equityCents` from the `coop_equity` ledger and trip `assertCoopState`;
  NEW-02 - `get_coop_equity` recommends `schedule_coop_capital_call` while a call is already
  scheduled (`observe.ts:3382-3391`), a tool that refuses with `CALL_ALREADY_SCHEDULED`.
- Night wiring spot-checked: `engine/finance/lending-night.ts:128-132` calls schedule, settle,
  overdue, failure and write-down in order (source-verified).
- Grep queries used: `PATRONAGE_CASH_PCT|COOP_CALL_DEFERRAL_CAP|coopEquityValueCents|capitalCallCents`;
  `coopCallDebtKey`; `coop_call_deferrals`; `scheduleEngineCoopFailure|writeDownCoopFailure|settleOverdueCoopCalls|settleDueCoopCapitalCalls`;
  `deliveryMissKey|deliveryWindowStandingDelta`; `premiumBand|premiumThresholdBand|coopNeighbourBand`;
  `coop_capital_call|pay_coop_call` in `observe.ts` and `observe-alerts.ts`.
- Direct reads: `engine/coop.ts` (full), `engine/coop-system.ts:1-560`,
  `tools/registry/community.ts:115-160,490-855`, `tools/registry/finance.ts:1900-2325`,
  `engine/reputation.ts:1-60`, `engine/competitor-arena.ts:85-160`,
  `engine/state/invariants.ts:235-294`.
- Evidence classes this pass: source-verified for every disposition; committed-artifact 0;
  runtime-probed 0; historical 0.
