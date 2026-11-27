# Stage 7 — Tools

All co-op actions must be exposed and reachable through the dispatcher, with a delivery action and a standing effect if the persona is to "deliver grain" to the co-op. The finance tools are registered and settled; the delivery/standing half is still missing.

## What works

- `financeToolEntries` (`src/farmbench/tools/registry/finance.ts:152`) is spread into `TOOL_REGISTRY` at `src/farmbench/tools/registry.ts:146`. The co-op tools are `get_coop_equity` (`:1171`), `join_coop` (`:1210`), `coop_capital_call` (`:1280`), `schedule_coop_capital_call` (`:1368`) and `record_coop_failure` (`:1473`); `get_coop_status` is in `observeToolEntries`. [[lat.md/tool-catalog#Tool catalog#Money and risk]]
- `join_coop` charges the membership share from cash and credits `coop_equity` (`finance.ts:1228-1241`), and `coop_capital_call` does the same for a call (`:1327-1332`). Dispatcher-level tests confirm cash/ledger deltas for join/call/failure (`tests/unit/tools/wave-c-coop.test.ts`).
- `get_coop_status` returns the scoring haircut and state equity (`observe.ts:1232-1237`), so the agent can read the NAV basis after mutations.

## What is broken or missing for an AI agent

- There is no `deliver_to_coop` (or equivalent co-op channel sale) tool: grep across `src/` finds no such tool and no use of `COUNTERPARTY.coop` (`src/farmbench/engine/reputation.ts:26` declares it). Eligibility is any `crop_sales + livestock_sales` ledger balance (`transfers-night.ts:54-58`), so "deliveries" are an accounting side effect of generic `sell_spot`.
- `recordSaleReputation` is not called anywhere in `transfers-night.ts:42-120`, so patronage never earns buyer standing and `reputationTermsMultiplier` stays neutral for the co-op counterparty. [[lat.md/community-welfare#Community and welfare#Counterparty reputation]]
- `get_coop_equity` accepts caller overrides (stage 3) and shares `action: 'get_coop'` with `get_coop_status`, an ambiguity for action-based routing.
- `schedule_coop_capital_call` checks affordability at schedule time (stage 5), so a planned call can be refused before the settlement deferral path can help.

## How to fix

1. Add a co-op channel delivery tool that consumes a specific inventory lot, posts a `crop_sales` leg tagged for the co-op and returns the eligible patronage volume.
2. Call `recordSaleReputation(state, COUNTERPARTY.coop, cashPatronageCents)` at distribution (or delete the unused counterparty key).
3. Make `get_coop_equity` state-derived and give the two reads distinct action names. [[lat.md/tool-domains#Tool domains#Registry groups]]

## Evidence

`finance.ts (tools):152,1171,1210,1280,1368,1473,1228-1241,1327-1332`; `registry.ts:146`; `observe.ts (tools):1222-1241`; `transfers-night.ts:42-120`; `reputation.ts:26`; `tests/unit/tools/wave-c-coop.test.ts`. Source-verified; probe unavailable. [[lat.md/tool-catalog#Tool catalog#Money and risk]]
