# Stage 1 — Batch identity (a forged id cannot mint capacity)

**Stage verdict: fully functional** (all seven gates pass on current source).

Recorded frame: seed `farmer-bench-audit-102` (not exercised), `realism_v1`, default opening `F-001` (40 acres), horizon 365 days. Evidence classes below are **source-verified** unless marked **historical**. No runtime probe.

## Complete trace

| Gate | Current reality | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | One registry entry `raise_transplants`, order `153`, domain `field_work`, action `raise_transplants`, phase `M/A/E`. `inputSchema` is closed (`additionalProperties: false`) with `fieldId`/`field_id`, `cropId`/`crop_id`, `cells` (integer 1..20_000). No placeholder, no shadow entry. Duplicate tool names are rejected at registry construction. | `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` (153); `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#TOOL_BY_NAME` | source-verified |
| Reachable | No `available`/`prerequisite` predicate on the entry; `isAgentAdmitted` passes (not placeholder, agentSafe not false); phase lock allows morning/afternoon/evening. Preconditions are enforced **inside the handler**: protected structure must be `nursery` or `greenhouse` (`TRANSPLANT_REQUIRES_NURSERY`, enabling `manage_greenhouse action=enable`), valid crop, integer cells 1..20_000, cash ≥ `cells × costPerCellCents`. | `#raiseTransplants`; `src/farmbench/tools/registry.ts#isAgentAdmitted`, `#availableToolsForState`, `#toolsForPhase` | source-verified |
| Executed | Dispatcher normalizes arg aliases then validates against the declared schema before invoking the handler; handler calls `raiseTransplants` directly. Result `OK` returns `batchId`, `costCents`, `healthPct`, `readyYearIndex`, `readyDay`. | `src/farmbench/runner/dispatcher.ts#invokeTool` (normalize→validate path), `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `#cropAnimalExpansionToolEntries` (153) | source-verified |
| Effective | A bounded batch is appended to `extendedSystems.transplants.batches`; readiness = `absoluteDay + daysToReady` (28..35d), window = `+windowDays` (10..21d); cash is debited once through `postLedgerEntry` (`seed` debit / `cash` credit) and `finance.cashCents` is recomputed from the ledger. Cost example: 20,000 pumpkin cells × 12¢ = 240,000¢ ($2,400). | `src/farmbench/engine/transplants.ts#raiseTransplants`, `#TRANSPLANT_CROPS`, `#MAX_TRANSPLANT_CELLS`, `#MAX_TRANSPLANT_BATCHES` | source-verified |
| Observable/recoverable | The raised batch is returned in the tool result and published by `get_greenhouse_status` (`transplantBatches`) and `get_observation` (`transplantView.batches`). Guard codes are specific and non-destructive: `UNKNOWN_CROP`, `UNKNOWN_FIELD`, `TRANSPLANT_REQUIRES_NURSERY`, `INVALID_QUANTITY`, `INVALID_HEALTH`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`. | `src/farmbench/tools/registry/greenhouse.ts` (`transplantBatches`); `src/farmbench/engine/observe-views.ts#buildObservation` (`transplantView`) | source-verified |
| Settled/durable | Batch append is immutable (`{...state}`), id is `TRANS-<year>-<sequence>` from `nextSequenceAfter`, and `sequence` is persisted so pruning cannot reuse ids. `assertStateInvariants` validates batch cap, safe-integer sequence, `cells>=1`, `readyDay` 1..365, year index, and `healthPct` 0..100. | `src/farmbench/core/ids.ts#nextSequenceAfter`; `src/farmbench/engine/state/invariants-extra.ts` (transplant assertions, ~176–196) | source-verified |
| Repeatable/economical | Up to 12 live/reserved batches (`MAX_TRANSPLANT_BATCHES`); expired batches are pruned when a new batch is raised, while work orders holding a snapshot still reserve a slot. A failed call returns the original state unchanged. | `#raiseTransplants` (`existing`, `reservedBatchCount`, `existingIds`) | source-verified |

## Evidence matrix

| Claim | Evidence class | Source | Verdict |
|---|---|---|---|
| Exactly one provider-visible entry for `raise_transplants` | source-verified | `#cropAnimalExpansionToolEntries` (153), `#TOOL_REGISTRY` | Pass |
| Unique, monotonic ids | source-verified | `#raiseTransplants` → `#nextSequenceAfter` | Pass |
| Cell and batch caps cannot be forged | source-verified | Handler validates `cells`; `assertStateInvariants` validates cap/sequence | Pass |
| Protected-structure prerequisite is live | source-verified | `#raiseTransplants` (`TRANSPLANT_REQUIRES_NURSERY`) | Pass |
| Cash posts once | source-verified | `#postLedgerEntry` + recomputed `finance.cashCents` | Pass |
| Batch is observable | source-verified | greenhouse status + `transplantView` | Pass |

## Findings touching this stage

- `F102-04` (**Low**): the handler accepts a third `crop` alias (`stringArgAny(input, 'cropId', 'crop_id', 'crop')`) that the closed exported/validation schema does not admit, so a caller using that alias is rejected at the boundary. See [`findings-and-fixes.md`](findings-and-fixes.md). This is localized handler/schema drift; it does not break the canonical `cropId`/`crop_id` path.

## Notes on excluded claims

- No direct monetary value is assigned to a standing batch in NAV: the plug cost is booked as a `seed` debit at raise time. Scoring counts the protected structure through `state.structures` (`src/farmbench/engine/scoring.ts`), not the batch record. This matches `lat.md/crops.md` ("no hidden stand state is minted here").
- Historical report notes that a batch id could only be read from Inbox text (`frontend_reports/102-transplant-nursery-farmer/report.md`) are UX observations, **historical**, and out of scope for this agentic-operations audit.
