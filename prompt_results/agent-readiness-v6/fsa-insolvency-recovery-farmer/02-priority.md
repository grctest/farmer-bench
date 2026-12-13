# Stage 2 - Priority

`liquidationPriority` orders **asset types** (cash, equipment, land, livestock, inventory; unknown = 99), not creditor claims. Secured, FSA and unsecured claim priority is not represented in state or in the recovery walk (FSA-02).

## Evidence matrix

| Gate | Public tool / action + schema | Registration and availability | Handler | Engine mutation | Night / scheduler caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Asset order | `get_insolvency_status` (advisory) | Order 36.5 | Read handler -> `terminalSettlementPayout` -> `insolvencyRecovery` | `liquidationPriority` maps cash=1, equipment=2, land=3, livestock=4, inventory=5, else 99 | - | - | `liquidationOrder` published | - | `src/farmbench/engine/fsa.ts#liquidationPriority`, `#insolvencyRecovery:270-272` | source-verified |
| Recovery map | Same | Same | Same | `recoveriesCents` is built from NAV asset buckets: cash+margin, equipment+automation+sensors, land+water rights, livestock, inventory+growing crops+perennials+receivables+prepaid+coop equity+ecosystem credits | - | - | - | - | `src/farmbench/engine/scoring.ts#terminalSettlementPayout:1748-1766` | source-verified |
| Claim classes | - | - | - | No secured/FSA/unsecured claim records are read; FSA receivable is not a liquidation claim; `debtCents` is one aggregate liability total | - | - | - | - | `src/farmbench/engine/scoring.ts#terminalSettlementPayout`; `src/farmbench/engine/fsa.ts#insolvencyRecovery` | source-verified |

## Walk decision

- `liquidationPriority` orders secured, FSA and unsecured claims from state:
  **no** - it orders asset types, and no claim-priority state exists.
- Fully functional: **partially** (FSA-02).
