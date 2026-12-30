# Stage 2 — Priority

## Scope

`liquidationPriority` orders claims/liquidation classes from state.

**Documented-behaviour note (not re-reported as a defect):** the current implementation orders
asset classes (`cash` 1, `equipment` 2, `land` 3, `livestock` 4, `inventory` 5, unknown 99) rather than
creditor classes. The prompt's post-remediation notes record this as documented behaviour; it is not
re-opened as a finding. No FSA/claim-class priority exists in the code (see the behavioural note below).

## Verdict

**Partially functional.** The ordering function is a live, consumed sort key over the recovery map and
is published post-terminal through `get_insolvency_status.liquidationOrder`. It has no effect on state
because nothing executes the settlement (see Stage 3, FSA-01).

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | No dedicated tool; the order is only published via `get_insolvency_status` after a terminal reason exists | `get_insolvency_status` returns `liquidationOrder` only when `reason !== null` | source-verified |
| Reachable | Reachable whenever `bankruptcyReason(state) !== null`; while solvent the tool returns `[]` | `get_insolvency_status` invoke | source-verified |
| Executed | Sort runs inside `insolvencyRecovery` on every read call; no state change | `insolvencyRecovery` | source-verified |
| Effective | `liquidationOrder` is computed by sorting `Object.keys(recoveriesCents)` on `liquidationPriority`; iteration order is exactly the priority order | `liquidationPriority`, `insolvencyRecovery` | source-verified |
| Observable & recoverable | Returned in `data.liquidationOrder`; agent can read the class sequence | `get_insolvency_status` | source-verified |
| Settled & durable | Nothing is settled; repeat calls return the same deterministic array | `insolvencyRecovery` (pure) | source-verified |
| Repeatable & economical | Pure function, idempotent, no coin or state change | `liquidationPriority`, `insolvencyRecovery` | source-verified |

## Complete trace

| Dimension | Detail | Source symbol | Class |
|---|---|---|---|
| Public tool / action & schema | Same `get_insolvency_status` envelope/schema as Stage 1. Output field `liquidationOrder: string[]`. | `src/farmbench/tools/registry/finance.ts#get_insolvency_status` | source-verified |
| Registration & availability | Registered at `order: 36.5`; `phase:'*'`; always available while admitted; retained post-bankruptcy as read-only. | `src/farmbench/tools/registry.ts#providerVisibleTools`, `#availableToolsForState` | source-verified |
| Handler | `terminalSettlementPayout` → `insolvencyRecovery` maps the forced-liquidation breakdown into `recoveriesCents` and sorts its keys. | `src/farmbench/engine/scoring.ts#terminalSettlementPayout` | source-verified |
| Engine mutation | None. `liquidationPriority` is a pure lookup; `insolvencyRecovery` is a pure fold. | `src/farmbench/engine/fsa.ts#liquidationPriority`, `#insolvencyRecovery` | source-verified |
| Scheduler / Night caller | None; no Night pass consumes the order. | — | source-verified |
| Persisted state & invariants | None; the order is derived, never stored. | `src/farmbench/engine/state/invariants.ts` | source-verified |
| Observation / alert | Not in `Observation`; only visible through the explicit tool call. | `src/farmbench/engine/observe.ts#buildObservation` | source-verified |
| Ledger / NAV settlement | No ledger or NAV effect. | — | source-verified |

## Behavioural note — claim classes

The prompt describes "secured, FSA and unsecured claims". Current code has no claim-class model:
`get_insolvency_status` reads the asset-class order from `liquidationPriority`; `fsaPaymentCents`/
`fsaPaymentReadout` are enrollment/payment helpers and do not participate in insolvency priority.
Per the resolved-item note, the asset-class ordering itself is not a defect, but the strategy's
"FSA payment priority" is therefore not a distinct behaviour to verify. Recorded as an intent/reality
mismatch at the persona level, not a new code defect.

## Status

- Evidence class: `source-verified`; no `runtime-probed` evidence.
- Outcome: order is live as a computation and a readout; it is not applied to any settlement.

