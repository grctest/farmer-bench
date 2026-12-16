# Stage 5 - Pivot C: exit or re-scope

Verdict: **Partially functional**.

Goal: cancelling orders, terminating crops/intercrops/land enterprises, firing workers, selling machines and retiring enterprises settles sunk costs, wages, lease obligations, disposal and lot effects, and deactivates the domain.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Cancel work | `cancel_work_order` (`scheduler.ts`) - status transition, no double-settle | source-verified |
| Terminate crop/intercrop | `terminate_crop` (`field-work.ts`), `terminate_intercrop` (`intercropping.ts` registry) - residue/N credit paths | source-verified |
| Land enterprise | `terminate_land_enterprise` with published clawback (`EARLY_EXIT_CLAWBACK_SHARE` 0.2) | source-verified |
| Fire worker | `fire_worker` keeps the final paycheck payable (per `CHANGELOG.md`) | source-verified (historical/committed note) |
| Sell machine | machinery sale nets condition-scaled resale minus commission/transport | source-verified |
| Retire enterprise | `retire_enterprise` (`src/farmbench/tools/registry/diversification.ts:644`) | source-verified |
| Livestock branch | `state.livestock` is replaced with `[]` (`diversification.ts`, livestock branch) - no inventory, work-order, contract or value write-off settlement | source-verified |
| Apiary branch | clears `apiary`, `apiarySeams` and maps `apiaryContracts` before returning OK | source-verified |
| Domain deactivation | `activeDomains` derives from remaining state; `assertDomainCapabilities` would fail if a dependent system ran without its domain | source-verified |

## Gate results

- Exposed/reachable: pass.
- Executed: **partial** - the livestock exit performs no settlement.
- Effective: **partial** - herd book value disappears without a ledger write-off, and linked lots/orders/contracts can be orphaned (F15-02).
- Observable: pass - OK returns a retired count.
- Settled/durable: **fail** for the livestock branch.
- Repeatable: pass.

Finding: F15-02 (Medium; I note the silent NAV write-off as the sharp edge).
