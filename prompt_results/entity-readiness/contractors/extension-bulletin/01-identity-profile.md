# Stage 1 - Identity and published profile

Configuration: seed `1`, ruleset `realism_v1`, opening scenario `standard`, 365 days / 1,460 ticks. No runtime probe was authorized; every status below is source-verified or committed-artifact.

## Question

The source is `extension_bulletin` (Extension bulletin, accuracy 0.78, bias 0.02, 3-day lag, 0.25 owner-hours, 0¢). Does `PUBLISHED_ADVICE_SOURCES` load it, does `adviceSource` resolve it, and does `get_advice` publish its id, kind, accuracy, bias, lag and owner hours?

## Evidence matrix

| Claim | Evidence class | Evidence | Status |
|---|---|---|---|
| `extension_bulletin` is a published source with kind `extension`, accuracy 0.78, bias 0.02, cost 0, lag 3, owner hours 0.25, `sellsRecommendation: false` | source-verified | `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES` (lines 62-71) | Match |
| `adviceSource('extension_bulletin')` resolves by id and throws `RangeError` for an unknown id | source-verified | `src/farmbench/engine/info-network.ts#adviceSource` (lines 134-143) | Pass |
| `get_advice` is registered exactly once | source-verified | `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` (line 239); no other `name: 'get_advice'` under `src/farmbench` | Pass |
| The entry is provider-visible and phase-open | source-verified + committed-artifact | entry `phase: '*'`, `domain: 'observe'`, no `available`/`prerequisite`; `src/farmbench/tools/registry.ts#isAgentAdmitted`; `docs/reference/tools/observe-5.json` entry `get_advice` (`schemaVersion: 1`) | Pass |
| The generic read publishes the full source table with id, kind, accuracy, bias, cost, lag, owner hours and conflict flag | source-verified | `src/farmbench/tools/registry/info-advice.ts` lines 362-378, 389-434 (`sources`) | Pass |
| The observation's info slice publishes the same source terms | source-verified | `src/farmbench/engine/observe.ts` lines 4157-4166 (`adviceSources`) | Pass, but the slice exists only once `extendedSystems.infoNetwork` exists (no opening seam) |
| A source-specific read publishes accuracy, bias, conflict, owner hours, cost | source-verified | `src/farmbench/tools/registry/info-advice.ts` lines 736-769 | Pass |
| A source-specific read publishes lag | source-verified | only inside the `staged` spread: `lagDays`, `publishedLagDays` (lines 748-762) | Gap for non-staged topics (EXT-09) |

## Full trace

- **Public tool/action and exact schema**: `get_advice`, domain `observe`, action `get_advice`, phase `*`, `readOnly: false`, hand-written closed `inputSchema` (`additionalProperties: false`) with `action`, `adviceReadId`, `read_id`, `signalRef`, `source`, `sourceId`, `source_id`, `topic`, `crop_id`, `field_id`, `herd_id`, `lot_id`, `machine_id`, `order_id`, `worker_id`, `work_order_id`, `yearIndex`, `fromDay`, `toDay`; every property is declared as `{}` and nothing is required. Committed artifact: `docs/reference/tools/observe-5.json`.
- **Registration and availability predicate**: one entry in `infoAdviceToolEntries`; `availableToolsForState` admits it in every phase because `phase: '*'` and it has neither `available(state)` nor `prerequisite`.
- **Handler**: `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` invoke (line 274 onward).
- **Engine mutation**: none for identity; source terms are the immutable `PUBLISHED_ADVICE_SOURCES` table.
- **Scheduler/Night caller**: not applicable (read/report).
- **Persisted state and invariants**: `extendedSystems.infoNetwork` records only when a paid/read action writes them; the source table itself is not persisted.
- **Observation/alert**: `observe.ts` info slice; `adviceAlerts` in `info-state.ts`.
- **Ledger/NAV settlement**: none.
- **Exact source symbols**: `PUBLISHED_ADVICE_SOURCES`, `AdviceSource`, `AdviceSourceKind`, `adviceSource`, `infoAdviceToolEntries`.

## Verdict

**Fully functional (source-verified)** for identity and profile publication: the published numbers match the prompt exactly and the source is exposed once. The only drift is that lag is not repeated on a source-specific read unless a signal is staged (recorded as EXT-09).
