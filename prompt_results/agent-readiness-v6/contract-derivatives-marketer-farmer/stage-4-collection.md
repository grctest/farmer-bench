# Stage 4 — Collection (contract and derivatives marketer)

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks). **Verdict: Fully functional by source.**

Delivery settlement, deferred-pay receivables, buyer-default haircut/write-off/delayed collection, `appeal_contract_default` and Night collection reconcile receivables and cash with unique IDs and standing restoration.

## Evidence matrix

| Item | Current source | Evidence class |
|---|---|---|
| `appeal_contract_default` (M/A/E) | `market-channels.ts:141` | source-verified |
| Forward/collections settlement | `marketing-contracts.ts#settleDueForwardContracts:754` / `#settleDueCollections:310` | source-verified |
| Default markers / evidence | `marketing-contracts.ts#clearBuyerDefaultMarkers:295` / `#appealEvidenceSatisfied:168` | source-verified |

## Complete trace

- **Public tool/action & schema:** appeal tool M/A/E; collection is Night-driven.
- **Registration & availability:** `market-channels.ts#marketChannelsToolEntries`; gated by recorded default.
- **Handler:** appeal requires evidence; clears default markers and restores standing.
- **Engine mutation:** receivable cleared; haircut/write-off posts once.
- **Scheduler/Night caller:** `settleDueCollections` Night pass clears due receivables.
- **Persisted state/invariants:** unique collection IDs; blacklist state persists.
- **Observation/alert:** `get_market_standing` reflects restoration.
- **Ledger/NAV settlement:** one posting per collection; NAV includes receivables.
- **Exact source symbols:** `marketing-contracts.ts#settleDueCollections/#clearBuyerDefaultMarkers/#appealEvidenceSatisfied`.

**No finding.** Restoration cannot mint cash in current source.
