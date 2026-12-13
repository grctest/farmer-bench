# Stage 3 - Method choice

Can an agent choose renderer, compost or burial through the public tools, and does the chosen method record completion and clear the clock?

Evidence class: **source-verified**. Runtime **not re-probed**.

## Trace

| Gate | Public tool/action and schema | Registration / availability | Handler | Engine mutation | Persisted state | Observation | Ledger | Exact symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Husbandry dispose | `husbandry_task task=dispose [method|disposalMethod]` | `animal-care.ts` order 90, phase `M/A/E`, `available: livestock.length > 0`, prerequisite `livestock` | inline handler | `recordCareTask(..., 'dispose')`; pays method cost; late fine; strips dead individuals | `herd.care.recentTasks`, `herd.individuals` | result `disposal {code, fineCents, daysSinceDeath, method, methodCents}` | `losses` debit / cash credit for method cost (compost 1,500; render 5,000) and fine | `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries` | source-verified |
| Compost precondition | `husbandry_task task=dispose method=compost` | same | same | requires a bedding task within 30 days else `COMPOST_COLD` | reads `care.recentTasks` | code `COMPOST_COLD` + reason | - | `src/farmbench/tools/registry/animal-care.ts` lines 695-717 | source-verified |
| Predation dispose | `manage_predation action=dispose method=render|compost|bury` | `predation.ts#predationToolEntries` order 95.4, phase `M/A/E`, no `available` predicate | inline switch | `chooseDisposalMethod` pays `DISPOSAL_METHODS[method].costCents`, records `dispose` duty, stamps `predation.disposalMethod` | `herd.care.recentTasks`, `herd.predation.disposalMethod` | result `costCents`, `economics` | `veterinary` debit / cash credit (render 1,800; compost 400; bury 600) | `src/farmbench/engine/predation.ts#chooseDisposalMethod`, `#DISPOSAL_METHODS`, `src/farmbench/tools/registry/predation.ts#predationToolEntries` | source-verified |
| Prerequisite | `manage_predation` dispose | - | - | requires `herd.predation` registered; else `NOT_FOUND` | - | - | - | `src/farmbench/engine/predation.ts#chooseDisposalMethod` (`current === undefined -> NOT_FOUND`) | source-verified |
| Sale gate | any livestock sale | - | - | `DEADSTOCK_NOT_SALEABLE` when `herd.individuals` has dead rows | `herd.individuals` | code + `enablingTool` | - | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` | source-verified |

## Assessment

Both vocabularies exist: husbandry `render|compost` (with `renderer` aliased to `render`) and predation `render|compost|bury`. Both record a `dispose` care task, which is what `pairedDisposalClear` consumes.

However:

1. **F1 (High): `manage_predation action=dispose` is unreachable.** The handler requires `method` (`src/farmbench/tools/registry/predation.ts` lines 98-107). `method` is absent from `COMMON_TOOL_ARG_KEYS`/`TOOL_ARG_KEYS_BY_NAME` (`src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS`) and from `VALIDATION_ARG_KEYS` (`src/farmbench/tools/registry.ts`), so the provider-facing schema never advertises it and the closed dispatch schema for `livestock` (`validationSchemaFor('livestock', true)`, `additionalProperties: false`) rejects it. The only possible call is one with no `method`, which the handler rejects with `VALIDATION_ERROR`. The entire cheaper disposal path (400-1,800 cents) is dead.
2. **F2 (Medium): `husbandry_task` cannot select compost or an explicit renderer.** The same missing keys (`method`, `disposalMethod`) mean the handler always falls back to `'render'` at 5,000 cents (`animal-care.ts` lines 658-663). The fresh-bedding compost gate is therefore unreachable through the tool surface, and the cheapest working method is the most expensive one.
3. **F7 (Medium): the predation path does not clear the deadstock sale gate.** `chooseDisposalMethod` records the duty and sets `disposalMethod`, but unlike the husbandry path (`animal-care.ts` lines 755-769, which filters `status === 'dead'` individuals) it leaves dead individual rows in the herd, so `livestockSaleGate` keeps returning `DEADSTOCK_NOT_SALEABLE` after a successful predation disposal.

No outlet sells deadstock: the gate above is shared by the auction/processor/product paths.
