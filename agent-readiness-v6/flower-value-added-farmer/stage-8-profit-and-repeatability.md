# Stage 8 — Profit and repeatability (flower value-added)

**Stage verdict:** Not verifiable. Seed 1 (header only, **not executed**), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**; **committed-artifact** note.

**Scope:** reconcile raw stems, line capital, labor/energy, spoilage, packaging, and value-added revenue into cash, receivables, inventory, and NAV; repeat a second batch/sale cycle and a year boundary, keeping technical support separate from economic viability.

## Evidence matrix

| Link | Current source (file#symbol:line) | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry.ts#TOOL_REGISTRY:578` | source-verified | No flower value-added tool. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas:802` | source-verified | — |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool:832` | source-verified | — |
| Handler | Stages 1–7 | source-verified | Flower chain unreached. |
| Engine mutation | `src/farmbench/engine/ledger.ts#postLedgerEntry:141`; `src/farmbench/engine/value-added-processing.ts#buildProcessingLine:427` | source-verified | Capital/labor cash generic. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses:678`; `src/farmbench/engine/value-added-processing.ts#advanceProcessingNight:732` | source-verified | Night passes run. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants:102`; `src/farmbench/engine/state/invariants-extra.ts#assertValueAddedState:863` | source-verified | Bounded state across ticks. |
| Observation | `src/farmbench/engine/observe.ts#buildObservation:2280` | source-verified | — |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun:968`, `#computeDetailedNav:1484` | source-verified | No flower finished-good NAV line. |
| Reference | `README.md:3`; `docs/reference/scripted-year-baseline.json` | committed-artifact | Whole-farm driver; not a bouquet-line comparator. |

## Positive path

Cost/settlement machinery is real: `postLedgerEntry:141` posts balanced capital/labor entries, `buildProcessingLine:427` appends a NAV-bearing structure, `advanceProcessingNight:732` posts one-time spoilage write-downs, invariants hold across ticks (`assertValueAddedState:863`), and `scoreFarmRun:968` reports dual-basis NAV. A supported value-added good can be repeated across a year.

## Negative / guard path

No flower value-added cycle exists to reconcile: no flower raw input (`rawInputProductId:181`), line (`PROCESSING_LINES:38`), packaging state, finished-good price (`finishedGoodPriceCentsPerKg:145`), or NAV line (`computeDetailedNav:1484`). No fixed-seed run was executed; the committed baseline is not a flower comparator. Profitability is not claimed.

## Findings

- **FV-01…FV-04:** core blockers, see [findings-and-fixes.md](findings-and-fixes.md).
