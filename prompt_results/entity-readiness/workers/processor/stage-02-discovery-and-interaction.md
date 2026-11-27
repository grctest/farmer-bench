# Stage 2: Discovery and interaction

## Claim under audit

Verify the agent can discover `processor` and initiate a real processor interaction (`send_to_processing`) through a public tool.

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `get_reputation` tool | source-verified | `get_reputation` (`community.ts:289-352`) is a `domain:'community'`, `phase:'*'` tool accepting `counterpartyId`/`counterparty_id`/`id`; for a plain id it returns the persisted record plus `band` (`:332-341`); for `neighbour:<id>` it overrides `score` with `neighbour.standing` (`:304-330`). With no id it returns `reputationReport(state)` plus `communityReport(state)` (`:343-350`). |
| `buildObservation` standing slices | source-verified | `buildObservation`'s sales view publishes a `buyerStanding` slice built from every persisted counterparty with `score`, `band`, `priceMultiplier` and `enablingTool:'get_market_standing'` (`observe-views.ts:1019-1028`); the full `reputation` slice is included in the observation payload (`:3112-3125,3458`). A `get_market_standing` tool is registered at `tools/registry/market-channels.ts:311`. |
| `send_to_processing` registers at `tools/registry/markets.ts:1057`; livestock-only gating in `registry.ts:701-711` | source-verified | The tool exists exactly once and is filtered by the `livestock` domain prerequisite. |
| `counterpartyKind('processor')` returns `'buyer'` (`negotiation.ts:40-49`) | source-verified | Processor is admitted as a buyer-grade counterparty. |
| Runtime probe status | not-probed | No fixed-seed public-dispatcher probe was run (no explicit operator authorization). All runtime-success claims are therefore not re-probed; source-derived arithmetic and caller-chain proofs only. |

## End-to-end trace

| Gate | Public tool / schema | Registration & availability | Handler → engine mutation | Scheduler / Night caller | Persisted state & invariant | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Discover | `get_reputation`/`get_market_standing` schemas admitted by `registry.ts` | `community.ts:289`, `market-channels.ts:311`; phase `*` | `getCounterpartyReputation(state,'processor')` returns persisted record | none | read-only | `get_reputation` data + observation slice | none | `community.ts#communityToolEntries`, `observe-views.ts:1019` | source-verified |
| Interact | `send_to_processing` (`markets.ts:1057`), livestock/prerequisite gated | registry single entry; `availableToolsForState` domain filter | `getBuyerStanding(state, COUNTERPARTY.processor)` at `registry/markets.ts:1268-1271`; payout uses `processorStanding.priceMultiplier` at `:1345` | synchronous tool; no Night system required for the payment | payout, inventory/cohort mutation; standing record unchanged by the sale | delivery acceptance reasons, `processorStandingScore`, `processorStandingPriceMultiplier` in tool data (`:1425-1426`) | ledger posting via the sale handler; processor standing has no NAV bucket | `tools/registry/markets.ts#marketsToolEntries`, `buyer-standing.ts#getBuyerStanding` | source-verified |

## Verdict

**Partially functional (interaction).** Discovery and a priced processor sale are wired source-verified; the sale writes no processor standing. No runtime probe.

## Findings raised by this stage

### P-02 — High — Completed processor sales never record processor standing

`registry/markets.ts:1268-1434` reads `getBuyerStanding(...processor)` for price but never calls `recordBuyerSale`/`recordSaleReputation` with the processor key, unlike `sell_spot` which calls `recordBuyerSale(state,'elevator',revenueCents)` at `:192`. The relationship is read-only on the sale side.

**Fix:** Call `recordBuyerSale(next, COUNTERPARTY.processor, payoutCents)` in the `send_to_processing` success branch beside the payout data assembly.

**Positive regression:** Send one processor lot, assert processor score increases by the published sale increment and the next payout uses the new multiplier.

**Negative regression:** Send a lot then assert the score is unchanged; the test must fail (guard against regression).

## Regression scenarios

Positive: discover the key, send an accepted lot and observe `processorStandingScore` and a priced payout. Negative: send from a non-livestock opening and expect the domain filter to hide `send_to_processing`.

## Audit frame

Seed `farmbench-audit-052`; ruleset `standard`; opening scenario `buildStartingState(catalog) default opening, day 1 morning`; horizon 365 days / 1460 phase ticks. Runtime was not re-probed — see the evidence matrix.
