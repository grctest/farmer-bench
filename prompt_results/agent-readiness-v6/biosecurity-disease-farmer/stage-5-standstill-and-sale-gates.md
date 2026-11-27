# Stage 5: Standstill and sale gates

## Verdict

**Partially functional.** Most livestock sale handlers call a gate, but different outlets call different authorities and some product processing paths gate inventory rather than the live herd, so parity is not proven.

## Public surface and trace

- **Public tool / action:** manage_livestock sell; cull_livestock; process_livestock; send_to_processing; sell_product; auction/processor delivery
- **Exact schema / aliases:** herdId, headCount/head, animalIds/cohort scope; certificate prerequisite on movement paths.
- **Registration & availability predicate:** Multiple registries: tools/livestock/registry-livestock.ts, registry-livestock-sales.ts, registry/animal-care.ts, registry/markets.ts.
- **Handler:** livestockSaleGate (livestock-sale-gate.ts:274), saleGateForHerd (livestock-cohorts.ts:1493), checkLivestockSaleAllowed (livestock-health.ts:92).
- **Engine mutation:** Rejection returns before head/inventory/cash mutation; removal via removeHead.
- **Scheduler / Night caller:** Withdrawal ticks advance in livestock ticks.
- **Persisted state & invariants:** herd.treatments, disease, movements, evasion-fine markers.
- **Observation / alert:** Gate rejection codes name enabling tool and reason.
- **Ledger / NAV settlement:** Cash only on allowed sales.

## Gate matrix

| Gate | Status / evidence |
| --- | --- |
| Exposed | Many entries, some duplicative sale verbs (source-verified). |
| Reachable | Gate prerequisites enforced handler-by-handler (source-verified). |
| Executed | Rejection before mutation in gated handlers (source-verified). |
| Effective | Withdrawal/standstill block sale (source-verified). |
| Observable | Specific codes (source-verified). |
| Settled | Cash posted only on allowed paths (source-verified). |
| Repeatable | No outlet-parity probe. |

## Evidence matrix

| Claim | Evidence class | Exact source symbol |
| --- | --- | --- |
| cull_livestock uses liveHeadSaleGateBlock | source-verified | tools/registry/animal-care.ts:899-901 |
| process_livestock uses livestockSaleGate with animal scope | source-verified | animal-care.ts:1110-1119 |
| send_to_processing body has no herd gate at entry | source-verified | tools/registry/markets.ts:1057-1075 |
| sell_product settles catalog inventory lots, not live herd head | source-verified | markets.ts:654-672 |
| Gate combines arrival standstill, withdrawal and quarantine | source-verified | livestock-sale-gate.ts:304, :360 |

## Notes

Alert: send_to_processing and sell_product do not visibly call livestockSaleGate at handler entry; they operate on inventory/receivables. Whether a quarantined herd can reach them via process_livestock first is a source-derived gap to probe.
