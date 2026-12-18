# Stage 3 — Method choice: two disposal vocabularies and which one clears the clock

**Stage verdict: Partial.** Both paths now record the shared `dispose` duty and both clear the Night compounding clock (DS-01 resolved). However, the primary `husbandry_task` path cannot express a method through its provider-facing schema, and the two paths diverge on price, prerequisites and sale-gate clearance.

## Evidence matrix

| Claim | Label | Source |
|---|---|---|
| `husbandry_task task=dispose` accepts `method`/`disposalMethod`, maps `renderer`→`render`, allows only `render|compost`, and rejects `COMPOST_COLD` without bedding within 30 days | source-verified | `src/farmbench/tools/registry/animal-care.ts:677-752` |
| Provider-facing `husbandry_task` schema declares `task`, `herd_id`, `instructionText` but **not** `method`/`disposalMethod` | source-verified | `src/farmbench/tools/registry.ts#mutationToolArgKeys:392-413,#fallbackInputSchema:435-465`; committed shard `docs/reference/tools/livestock-4.json:9-219` |
| Dispatch validation uses the broad domain schema, so a caller that knows the hidden key can still pass `method` | source-verified | `registry.ts:882-885`, `#validationSchemaFor:260-279`, `#VALIDATION_ARG_KEYS:637-651` |
| `manage_predation action=dispose` accepts `render|compost|bury`, requires a predation seam (`NOT_FOUND` otherwise) and calls `chooseDisposalMethod` | source-verified | `src/farmbench/tools/registry/predation.ts:98-121`; `src/farmbench/engine/predation.ts#chooseDisposalMethod:746-779` |
| `chooseDisposalMethod` records the shared duty via `recordDisposalCareTask` and stores `disposalMethod` on the seam | source-verified | `predation.ts:761-777` |
| `husbandry_task` dispose filters dead individual rows; `manage_predation` dispose does not | source-verified | `animal-care.ts:775-789` vs `predation.ts:746-779` |
| `DISPOSAL_METHODS` prices render 1,800 / compost 400 / bury 600 and scales predation (0.85/0.9/1) and disease (0.75/0.85/1) exposure | source-verified | `predation.ts#DISPOSAL_METHODS:138-167` |
| Both paths' dispose ordinals feed `pairedDisposalClear`, which clears the compounding clock | source-verified | `care.ts#recordDisposalCareTask:746-752`, `#pairedDisposalClear:724-743`; `livestock-husbandry.ts#staleDisposalClock:1556-1560` |

## Complete trace

- **Public tools/exact schemas.** `husbandry_task` (order 90, domain livestock, phase `M/A/E`, `available: state.livestock.length>0`, `prerequisite:'livestock'`), provider keys include `task`, `action`, `verb`, `herd_id`, `instructionText`; dispatch keys are the broad livestock domain set. `manage_predation` (order 95.4, phase `M/A/E`, no availability gate), provider keys `action`/`verb`, `herd_id`, `method`, `control_id`, `permit`.
- **Registration/availability.** `TOOL_REGISTRY` assertion rejects duplicate names (`registry.ts:907-917`); exactly one entry each for `husbandry_task` and `manage_predation`. `availableToolsForState` hides nine other livestock mutations until `hasDomain(state,'livestock')`; neither disposal path is in that set (`registry.ts:1041-1051`).
- **Handler.** `animal-care.ts#invoke` `rawTask==='dispose'` branch; `predation.ts#invoke` `case 'dispose'`.
- **Engine mutation.** `animal-care.ts`: `payCost` 2,500 care + 1,500 compost or 5,000 render (+15,000 late), optional −2 health, remove dead individuals. `predation.ts`: `pay` 1,800/400/600 to `veterinary`, `recordDisposalCareTask`, set `predation.disposalMethod`.
- **Scheduler/Night caller.** Neither tool runs at Night; both are synchronous `M/A/E` handlers. Night just consumes the recorded duty via `staleDisposalClock`/`uncollectedCarcassCount`/`deadStockDisposalGate`.
- **Persisted state/invariants.** `herd.care.recentTasks` (`dispose`, bounded 20 per herd by `care.ts#MAX_CARE_TASK_RECORDS`), `herd.predation.disposalMethod` validated by `invariants-livestock.ts#assertPredationState:429-432`, `herd.individuals`, ledger once keys.
- **Observation/alert.** `get_observation.sales.disposal.disposed` uses `>=` (`observe-views.ts:1597-1600`) while `pairedDisposalClear` uses `>`; `predation.ts#deadStockDisposalGate` publishes `DEAD_STOCK_OVERDUE` naming `manage_predation`.
- **Ledger/NAV.** Both paths post balanced expense/cash entries; deadstock write-offs already occurred at death (`livestock-value.ts#livestockWriteOffEntries`).
- **Exact symbols.** `animal-care.ts:677-790`, `predation.ts:98-121,746-779,138-167`, `care.ts:724-752`, `registry.ts:392-413,435-465,622-624,738-785`, `docs/reference/tools/livestock-4.json:9-219`.

## Verdict on "which path clears the clock"

- **Compounding clock:** both paths clear it by writing a `dispose` care task; this is DS-01 resolved.
- **Sale gate:** only the `husbandry_task` path removes dead individual rows, so `livestockSaleGate`'s `DEADSTOCK_NOT_SALEABLE` check (`livestock-sale-gate.ts:668-685`) can reopen after that path; the predation path leaves the gate blocked (DS-11).
- **Method choice:** only the predation path is provider-advertised with `method` on the primary surface; `husbandry_task` defaults to `render` when the hidden key is omitted (DS-05).

## Residual findings

DS-01 resolved (do not re-report). Open: DS-05 (Medium provider-schema gap), DS-11 (Low sale-gate divergence), DS-02 (wrong remedy hints).
