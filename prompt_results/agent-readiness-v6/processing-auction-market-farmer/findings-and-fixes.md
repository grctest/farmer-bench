# Findings and fixes — processing-and-auction market farmer (current-source re-audit)

Source-only snapshot dated 2026-11-29, re-derived from current `src/` (HEAD `b170effb`). No test, probe, CLI or provider was run. Every prior claim was re-checked against current source.

## Still open

| ID | Severity | Stage | Grounded finding | Current source (exact symbol) | Proposed fix | Positive regression | Negative regression |
|---|---|---|---|---|---|---|---|
| PA-01 | Medium | 1,2,7 | `send_to_processing` never reads a caller `herdId`; it picks the first species-matching herd with `head>=headCount`, so an agent cannot target a specific pen and may route a standstill/low-welfare herd while a clean one exists | `tools/registry/markets.ts:1089-1133` (only `species`, `headCount`, `pickupDay` read; `find` at `:1133`) (source-verified) | Accept `herdId`/`herd_id` via `stringArgAny`, require species/head match, return `UNKNOWN_ID` when absent/ambiguous | A caller-specified clean herd is debited and booked | An unknown/ambiguous `herdId` is rejected without state change |
| PA-02 | Low | 5 | `weightClassAdvice` is advisory-only with no live sale/cull timing caller; it cannot invent a price or bypass a gate but yields no realized decision | `engine/market-rhythm.ts#weightClassAdvice:155`; `tools/registry/market-rhythm.ts:8,93`; no other caller (source-verified) | Wire advice into a result a cull/sale tool consumes as a ready-day hint, or label purely advisory | Advice changes a real delivery/cull day | Advice never changes a sale price or gate outcome |
| PA-03 | Low | 7 | No processor-vs-auction net-proceeds counterfactual; committed lens 43 exists but is dated evidence | `docs/reference/scripted-year-baseline.json#lensCounterfactuals` (lens `43-live-animal-auction-farmer`, seed 3, metric nav) (committed-artifact) | Publish a fixed-seed outlet-lens counterfactual with a reviewed floor | Net-optimal routing shows a positive cash/NAV delta | Wrong routing/blocked sales show lower net cash |

Severity tally: Medium 1, Low 2 (Critical 0, High 0).

## Now fixed / refuted in current source (historical)

- Prompt suspicion "two processor handlers do not share capacity": **refuted** — both `send_to_processing` and the older processor-delivery path call `processorCapacityForState` and `processorDeliverySlots` (source-verified).
- Prior "private settlement helper has no live Night caller": **refuted** — `settleDueProcessing` is called by `createMarketSystem` at `engine/market-system.ts:324` (source-verified).
