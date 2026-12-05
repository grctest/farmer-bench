# 73 Stage 1 — Orientation

Verdict: **Partially functional** (source-verified). Slot/preview readouts exist, but no readout publishes a comparable net processor-vs-auction price, and the queue preview does not model future bookings (PA-03/PA-05).

| Tool/schema | Registration | Handler | Mutation | Night caller | State | Observation | Ledger | File:symbol | Verdict |
|---|---|---|---|---|---|---|---|---|---|
| `get_observation` (fallback schema, `*`) | registry `observe.ts:314` | `buildObservation` | none (read) | n/a | herds/inventory/scheduled projected | scheduled deadlines via `observe-views.ts:3459` | n/a | `engine/observe.ts#buildObservation` | Source-verified |
| `get_herd_status` (`herdId/cursor/limit`) | `foundation.ts:135`, phase `*` | `herdStatus` | none | n/a | head/weight/condition, `standstillStatus`, withdrawal (group), minerals | full status payload, page cap 25 for detail | n/a | `tools/registry/foundation.ts:1006-1051,365-436` | Source-verified; arrival standstill not in `standstill` field (see 74 MV-03) |
| `get_processor_queue` (`horizonDays`) | `markets.ts:1727-1739` order 74.1, `*`, readOnly | `manageProcessorQueue` | none | n/a | reads `processorCapacityForState` (legacy today usage) | returns slot plan | n/a | `tools/livestock/registry-livestock-depth.ts:91-131` | Preview ≠ future booking reality (PA-03) |
| `get_livestock_movements` | `foundation.ts:143` | foundation invoke | none | n/a | `movementPage` + full rows in report | paged+full (see 74) | n/a | `tools/registry/foundation.ts:1052-1075` | Source-verified |
| `manage_markets action=weight` | `market-rhythm.ts:20-103` order 114, `M/A/E` | weight branch | none | `advanceMarketRhythmNight` is separate Night price pass (`finance-system.ts:201`) | none | advisory class only | none | `tools/registry/market-rhythm.ts:63-96` | Advisory; PA-07 |
| `get_cull_quote` / `get_auction_quote` | `quotes.ts:406-464,511-593`, `*` readOnly | quote handlers | none | n/a | quote inputs partly caller/default, not herd | preview prices | none | `tools/registry/quotes.ts` | **Misleading vs settlement (PA-05)** |
| Processor payout preview | — none — | — | — | — | — | no tool publishes send/processor net | — | — | Gap: compare only by `dry_run` or committing |

Trace: `TOOL_REGISTRY` (`tools/registry.ts:584-650`, duplicate names throw at construction, source-verified) → `providerVisibleTools` (non-placeholder, `registry.ts:771-773`) → `availableToolsForState` (`registry.ts:745-764`; `send_to_processing` is livestock-gated) → `normalizeToolArgKeys` (`registry-types.ts:358-406`, snake→camel + `quantity`→`quantityKg` only; no `head`→`headCount` mirroring) → handlers below.

Defects in this stage: PA-03 (queue plan applies today's remainder to each of 7 days and ignores `state.scheduled`/slot-ledger future bookings, `registry-livestock-depth.ts:107-118`), PA-05 (quotes decoupled, findings file). Gate clocks are discoverable only by attempting a sale or reading `get_herd_status` withdrawal/standstill fields plus observation arrival alert (`observe-alerts.ts:2823-2834`).
