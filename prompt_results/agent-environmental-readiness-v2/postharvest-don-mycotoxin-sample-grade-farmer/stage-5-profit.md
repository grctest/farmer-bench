# Stage 5 - Profit

Does the sample dockage reach cash once, and does a cool dry bin show a real counterfactual advantage?

## Verdict: Partially functional

## Evidence matrix

| Check | Result | Evidence | Class |
|---|---|---|---|
| Settlement ticket | itemized deductions incl. `mycotoxin_dockage` | `src/farmbench/engine/elevator.ts:916-946` | source-verified |
| Whole cents enforced | each deduction validated as non-negative safe integer | `src/farmbench/engine/elevator.ts:931-945` | source-verified |
| Reputation applied once | throws on double application | `src/farmbench/engine/elevator.ts:951-967` | source-verified |
| Spot price path | `settledLotPriceCents` with `spotGrade` | `src/farmbench/tools/registry/markets-tool-sell-spot.ts:607-650` | source-verified |
| Sample grade settles at engine quote | no premium floor | `lat.md/crops.md#Engine-authoritative settlement` | committed-artifact |
| Cool dry bin advantage | lower index -> higher grade -> higher price | `src/farmbench/engine/drying.ts:943-944` | source-verified |
| Fixed-seed counterfactual | **Not run** - runtime not authorized | - | - |

## Per-stage trace

- **Tool / schema:** `sell_spot`, elevator delivery.
- **Registration / availability:** markets/logistics domains.
- **Handler:** `sellSpotLot` / `buildSettlementTicket`.
- **Engine mutation:** inventory removed, cash credited, ticket lines posted.
- **Scheduler / Night caller:** settlement synchronous; Night limit orders use the same gate.
- **Persisted state / invariants:** deductions are non-negative whole cents; gross is safe-integer checked.
- **Observation / alert:** the ticket is returned in the sale response.
- **Ledger / NAV:** one cash posting per sale; `computeNav` reads inventory value after the lot leaves.

## Notes

The dockage posts once through the shared ticket. The counterfactual advantage of a cool dry bin follows from the index being increasing in temperature and moisture, but the fixed-seed run was not executed. One caveat: some outlets compute a *display* risk at 20 C that differs from settlement's bin-temperature risk (MYC-01), so the agent's expected payoff from cooling can be misstated even though cash settles correctly.
