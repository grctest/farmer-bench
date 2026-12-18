# Stage 6 — Settled and durable

**Gate.** Cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.

**Stage result: Pass** for cash/inventory/NAV and persistence. Standing state is durable and bounds-checked; NEW-01 corrupts its *meaning* over repeated cycles but does not unbalance the ledger.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Balanced placement posting | `input-market.ts:921-933`: debit `prepaid_expenses`, credit `cash`, both `costCents` | source-verified |
| Balanced delivery posting | `input-market.ts:1078-1094`: debit `inventory`, credit `prepaid_expenses`, both `amountCents` | source-verified |
| Balanced cancel posting | `input-market.ts:424-453`: debit `cash` (refund) and optionally `marketing` (fee), credit `prepaid_expenses` total amount | source-verified |
| Standing persisted in state | `reputation.ts#adjustReputation:240-248` returns new state with `counterparties[key]` | source-verified |
| Bounds invariant | `state/invariants-community.ts#assertReputation:200-232` (integer 0..100, non-negative counters, valid stamps) | source-verified |
| Snapshot/reload round-trip | `state/invariants-standing-reload.ts#assertStandingReloadRoundTrip:22-97`, called `invariants.ts:195` | source-verified |
| Per-tick invariant gate | `tick.ts#runTick:105-118` asserts summary invariants and `assertStateInvariants` every tick | source-verified |
| Once-key persistence | `inputSupplierSettlementKey` / cancel marker stored in `programsState.applications`; uniqueness checked by `invariants-extra.ts#assertProgramsState:1969-1988` | source-verified |
| NAV includes cash/inventory, not supplier score | `scoring.ts#computeNav:1032`, `#scoreFarmRun:1291`; landlord standing bucket at `scoring.ts:655-660`; no input-supplier bucket | source-verified |
| Year boundary | No year reset of `state.reputation` found; opening seed only at `scenario.ts:811-815`; per-day `lastUpdate*` stamps bounded | source-verified |
| Standing corruption risk | NEW-01 (`placeInputOrder:977-986` vs `cancelInputOrder:454-475`) | source-verified → High finding |

## Complete trace

- **Public tool/action + exact schema.** `order_input`, `cancel_input_order` (M/A/E); `get_observation`, `get_reputation`, `get_nav_breakdown` (`*`) for reads. No action posts directly to NAV.
- **Registration and availability predicate.** As prior stages; `TOOL_REGISTRY:844`, `providerVisibleTools:968`, `availableToolsForState:1054`.
- **Handler.** `inputs.ts:165-486` / `:499-510` return the mutated state from `placeInputOrder` / `cancelInputOrder`.
- **Engine mutation.** Ledger via `postLedgerEntry`, `finance.cashCents = accountBalanceCents(ledger,'cash')`, `state.scheduled`, `state.inventory`, `state.reputation`, `programsState.applications`.
- **Scheduler/Night caller.** `deliverDueInputOrders` at `market-system.ts:987` converts prepaid to inventory at the morning tick; `runTick:102-104` then runs invariants.
- **Persisted state and invariants.** `state/types.ts` fields; `assertReputation`, `assertProgramsState`, `assertStandingReloadRoundTrip`, `assertStateInvariants`; canonical hashing/persistence per `lat.md/persistence-formats.md`.
- **Observation/alert.** `get_observation().reputation` and `get_input_market` read the persisted truth; notices as stage 5.
- **Ledger/NAV settlement.** Double-entry postings are balanced; NAV's cash/ledger buckets and inventory value reflect the standing-adjusted price. The supplier score is a non-NAV relationship state, consistent with the reputation module header (`reputation.ts:1-5`) and `lat.md/community-welfare.md:41-43`.
- **Exact source symbols.** `engine/input-market.ts#placeInputOrder`, `#cancelInputOrder`, `#deliverDueInputOrders`, `#inputSupplierSettlementKey`; `engine/reputation.ts#adjustReputation`; `engine/ledger.ts#postLedgerEntry`, `#accountBalanceCents`; `engine/state/invariants-community.ts#assertReputation`, `#assertProgramsState`, `#assertStandingReloadRoundTrip`, `engine/tick.ts#runTick`, `engine/scoring.ts#computeNav`, `#scoreFarmRun`.
- **Evidence class.** source-verified; runtime not re-probed.

## Assessment

- Settled and durable: **Pass** — each money movement posts once with a balanced ledger; standing survives tick, phase and year boundary and is bounded/reload-checked.
- Caveat: NEW-01 allows a durable but undeserved score increase (flat −1 dock vs +2 credit); this is a semantic corruption of standing, not a posting or NAV imbalance, and is tracked as High in findings-and-fixes.md.
