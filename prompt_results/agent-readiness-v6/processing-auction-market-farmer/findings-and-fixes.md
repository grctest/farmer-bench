# Findings and fixes — processing-and-auction market farmer (source-first re-audit)

Source-only snapshot. No test, probe, CLI or provider was run; proposed regressions are not executed.

| ID | Severity | Stage | Grounded finding | Current source (exact symbol) | Proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|
| PA-01 | Medium | 1,2,7 | `send_to_processing` never reads a caller `herdId`; it picks the first species-matching herd with `head >= headCount`, so an agent cannot target a specific pen and may route a standstill/low-welfare herd while a clean one exists | `src/farmbench/tools/registry/markets.ts#send_to_processing` :1073-1110 (only `species`, `headCount`, `pickupDay` read) | Accept `herdId`/`herd_id` via `stringArgAny`, require it to match species and head, and return `UNKNOWN_ID` when absent or ambiguous | A caller-specified clean herd is the one debited and booked | An unknown/ambiguous `herdId` is rejected without state change |
| PA-02 | Low | 5 | `weightClassAdvice` is advisory-only with no live sale/cull timing caller; it correctly cannot invent a price or bypass a gate but yields no realized decision | `src/farmbench/engine/market-rhythm.ts#weightClassAdvice` :155; `src/farmbench/tools/registry/market-rhythm.ts:8,93`; no other caller | Wire the advice into a `manage_markets action=weight` result that a cull/sale tool consumes as a ready-day hint, or label it purely advisory in the tool description | Advice changes a real delivery/cull day | Advice never changes a sale price or gate outcome |
| PA-03 | Low | 7 | No processor-vs-auction net-proceeds counterfactual; committed reference seeds 1–3 are unprofitable | `docs/reference/scripted-year-baseline.json` (committed-artifact); `README.md:3` | Publish a fixed-seed outlet-lens counterfactual after PA-01 with a reviewed floor | Net-optimal routing shows a positive cash/NAV delta | Wrong routing/blocked sales show lower net cash |

Severity tally: Medium 1, Low 2. The prompt's suspicion that the two processor handlers do not share capacity was **refuted**: both call `processorCapacityForState` and `processorDeliverySlots`.
