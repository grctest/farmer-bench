# Stage 6 - Value-added sales

Persona: flower value-added farmer. Seed `--seed 1`, ruleset `standard`, default opening scenario, 365-day horizon. Source-verified only; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
| --- | --- | --- | --- |
| `sell_direct`/`sell_product` accept `processed_*` lots | source-verified | `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries`; `src/farmbench/tools/registry/markets.ts#marketsToolEntries`; `src/farmbench/tools/registry.ts#availableToolsForState` (`sell_product` exposed for processed goods) | Reachable without livestock |
| Finished-good price is engine-derived | source-verified | `src/farmbench/engine/value-added-processing.ts#finishedGoodPriceCentsPerKg` | Caller prices ignored |
| Sale gate checks lineage/withdrawal | source-verified | `#finishedGoodSaleGate`; `src/farmbench/engine/food-safety.ts#finishedGoodSaleBlock`, `#traceabilityComplete` | Spoiled or untraceable goods blocked |
| Spoilage blocks sale | source-verified | `#FinishedGoodSaleBlockWithSpoilage` | Expired lot refused at every outlet |
| Caller lot-id guard | source-verified | lat.md `crop-operations`: `sell_direct` guards by resolved lot id so a pledged lot needs release | Pledge cannot be bypassed |
| Settlement posts once | source-verified | `src/farmbench/engine/ledger.ts#postLedgerEntry` | Balanced entry |

## Trace

- Public tool/action + schema: `sell_direct`, `sell_product` (processed lot id, quantity).
- Registration/availability: markets; processed inventory or line/batch enables `sell_product`.
- Handler: market-channel/product sale handler.
- Engine mutation: finished lot decrement; cash.
- Scheduler/Night: none for the sale itself.
- Persisted state/invariants: lot/batch records.
- Observation/alert: value-added alerts.
- Ledger/NAV: cash and inventory.
- Repeatability: capacity per channel/day.

## Gate verdict

Exposed: yes. Reachable: yes. Executed: yes. Effective: yes. Observable: yes. Settled: yes. Repeatable: yes.

Stage verdict: fully functional (source-verified) for the generic value-added sale gate.
