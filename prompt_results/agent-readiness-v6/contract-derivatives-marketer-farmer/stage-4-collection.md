# Stage 4: Collection — contract-derivatives-marketer-farmer

## Stage verdict

Partially functional (receivable clearing real; delayed recovery dead — source-verified)

## Scope

Delivery settlement, deferred receivables, buyer-default haircut/write-off, `appeal_contract_default`, Night collection, blacklist/standing restoration and cash/NAV reconciliation.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `appeal_contract_default` (`market-channels`, M/A/E) plus `settle_elevator`/sale tools; collection is Night-only | source-verified |
| Provider schema / fallback / aliases | Handler requires `buyer`/`buyerId` plus evidence (declared in `REQUIRED_TOOL_ARGS`); aliases mirrored at dispatch | source-verified |
| Dispatcher validation | Dispatcher phase/idempotency/validation apply; appeal requires both a stated argument and `appealEvidenceSatisfied` | source-verified |
| Handler | `market-channels.ts#appeal_contract_default` → `clearBuyerDefaultMarkers`, `adjustReputation`; settlement via `settleDueForwardContracts`/`settleDueCollections` | source-verified |
| Engine mutation | `settleDueForwardContracts` debits cash, credits receivables, applies `BUYER_DEFAULT_HAIRCUT_PCT`, records standing/blacklist, and may schedule a delayed collection | source-verified |
| Scheduler / Night caller | `settleDueForwardContracts` runs in the Night settlement sweep; `settleDueCollections` clears dated `collection` items | source-verified |
| Persisted state / invariants | Receivable id/contract id/collection id uniqueness enforced; `receivableCents` zeroed after clearing | source-verified |
| Observation / alert | `buildObservation` exposes outstanding receivables, deadlines and standing; `get_market_standing` shows blacklist state | source-verified |
| Ledger / NAV / scoring | Cash/receivables ledger posts once; `computeNav` prices remaining receivables and haircuts via `deferredSaleClawbackCents` | source-verified |

## Positive path

A deferred-pay receivable settles on its payment day; a recorded buyer default halves it, docks standing, blacklists the buyer, and a successful appeal restores standing and clears the marker.

## Negative / guard path

A second settlement cannot double-clear the same receivable; an appeal with only an argument fails `appealEvidenceSatisfied`; delayed collection never creates an item while the recovery rate is zero (M-35-3).

## Exact source citations

- src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts#settleDueCollections#buyerDefaultKey#clearBuyerDefaultMarkers#appealEvidenceSatisfied
- src/farmbench/tools/registry/market-channels.ts#appeal_contract_default

## Evidence labels

**source-verified** for all traced rows; **historical** for any prior audit lead; **committed-artifact** for the published reference. No row is **runtime-probed**: no test, script, probe, CLI command or provider was run.

## Stage-specific findings


- **M-35-3 (Medium)** — Delayed buyer-default collection has a zero recovery rate and never schedules.
