# Stage 7 — Tool exposure and price authority

*Do the finance/community registries expose the co-op actions to the dispatcher,
and are caller-supplied prices rejected in favour of the engine quote?*

## Source-verified

| Tool | Registry file / symbol | Line |
|---|---|---|
| `get_coop_status` | `src/farmbench/tools/registry/observe.ts` | 1641 |
| `get_coop_equity` | `src/farmbench/tools/registry/finance.ts#financeToolEntries` | 2190 |
| `join_coop` | `src/farmbench/tools/registry/finance.ts` | 2241 |
| `coop_capital_call` | `src/farmbench/tools/registry/finance.ts` | 2354 |
| `schedule_coop_capital_call` | `src/farmbench/tools/registry/finance.ts` | 2518 |
| `record_coop_failure` | `src/farmbench/tools/registry/finance.ts` | 2628 |
| `leave_coop` | `src/farmbench/tools/registry/finance.ts` | 2686 |
| `pay_coop_call` | `src/farmbench/tools/registry/finance.ts` | 2757 |
| `deliver_to_coop` | `src/farmbench/tools/registry/community.ts#communityToolEntries` | 516 |

Both entry sets are spread into the dispatcher's registry in
`src/farmbench/tools/registry.ts` (finance at line 169, community at line 203).

Price authority:

- `deliver_to_coop` ignores caller `price` / `priceCentsPerBu` and prices from
  `spotQuoteForLot(state, lot.id, COOP_DELIVERY_BUYER_ID)` plus the published
  channel premium (`community.ts` ~line 703–727).
- `REJECTED_PRICE_ARG_KEYS` in
  `src/farmbench/tools/input-schema-fallbacks.ts` (line 941) carries the shared
  rejected-price list; tools that honour an arg must echo it or the dispatcher
  returns `VALIDATION_ERROR` (see the `get_coop_equity` probe).

## Runtime-probed (`--seed 1`)

`run/probe-coop-season.output.txt`:

- The dispatcher's `availableTools` contained all nine co-op tools
  (`get_coop_status`, `get_coop_equity`, `join_coop`, `coop_capital_call`,
  `schedule_coop_capital_call`, `record_coop_failure`, `leave_coop`,
  `pay_coop_call`, `deliver_to_coop`).
- `get_coop_equity` with `{equityCents: 999999, haircutPct: 0.99}` returned
  `VALIDATION_ERROR` (`unsupportedArgs: ["equityCents"]`) instead of echoing a
  caller value; with `{}` it returned the engine value `valueCents: 85000`.
- `deliver_to_coop` with `{priceCentsPerBu: 999, price: 999}` returned `OK`
  with `priceCentsPerBu: 45` (engine quote), `ignoredArgs: ["price",
  "priceCentsPerBu"]`, and `revenueCents: 225000`.
- `schedule_coop_capital_call` with `{callPct: 0.5, dueDay: 2}` returned
  `ignoredArgs: ["callPct", "dueDay"]` and the derived `callPct: 0.1`,
  `dueDay: 15`.
- `pay_coop_call`, `record_coop_failure` and `leave_coop` were all reachable;
  `record_coop_failure` returned `OK` and `leave_coop` returned `OK` in the
  gating probe. `pay_coop_call` was confirmed registered and its no-debt path
  returns `NO_DEFAULT` by source inspection.

## What works

- All nine co-op actions are registered and reachable through the dispatcher.
- Caller-supplied prices, call percentages and due dates are rejected/ignored;
  the engine-derived quote/terms are used.
- `get_market_channels` and `get_market_offers` list `coop_contract` and the
  published 2% channel premium.

## What is broken or missing for an agent

1. **`get_market_channels` labels the `coop_contract` channel
   `enablingTool: "sell_spot"`.** Only `deliver_to_coop` records patronage-
   eligible `deliveredBushels`; the generic spot path does not. An agent that
   follows the channel's advertised enabling tool can sell to the co-op channel
   and miss the patronage pool entirely.
   *Fix:* in `src/farmbench/tools/registry/quotes.ts` (the `get_market_channels`
   row builder, `enablingTool: isDirectChannel ? 'sell_direct' : 'sell_spot'`,
   ~line 394), use `deliver_to_coop` when `channel.channel_type === 'coop'`; or
   exclude `coop_contract` from the spot-destination ranking.

2. **Co-op tool gating inconsistency** (covered in Stage 6 / F1): the tools are
   reachable but do not all gate on `coopMembershipActive`.

## Fix summary

| Severity | Location | Fix |
|---|---|---|
| P2 | `src/farmbench/tools/registry/quotes.ts` (`get_market_channels` row builder) | Report `deliver_to_coop` for the `coop` channel |
| P1 (shared) | `src/farmbench/tools/registry/{finance,community}.ts` | Gate co-op mutation tools on `coopMembershipActive` |
