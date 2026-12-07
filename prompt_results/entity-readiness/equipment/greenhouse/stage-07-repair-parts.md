# Stage 7 - Repair and parts

## Stage question

Can failed climate equipment and protected structures be restored through real repair; does `repairStructureToolEntries` expose the protected-cultivation structures with matching schemas; does repair restore condition and clear storm damage only at full condition; do parts and labour post once; and is repair observable and reachable for a faulted greenhouse?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verified | no runtime probe |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| `repair_structure` is provider-visible | `src/farmbench/tools/registry/machinery-repair.ts:410` | source-verified | Confirmed |
| Structure slice is the filtered tool entry | `src/farmbench/tools/registry/machinery-repair.ts:558-560` (`repairStructureToolEntries`) | source-verified | Confirmed |
| Repair requires a completed construct order + loader | `src/farmbench/tools/registry/machinery-repair.ts:432-462` | source-verified | Confirmed |
| Protected greenhouse described in the tool | `machinery-repair.ts:403-408` (greenhouse, high tunnel, nursery, cold frame) | source-verified | Confirmed |
| Cost from full-condition basis, one posting | `machinery-repair.ts:488-521` | source-verified | Confirmed |
| Storm damage cleared only at 100 | `machinery-repair.ts:493-505`, `:507-509` | source-verified | Confirmed |
| Second repair needs a new construct order | `constructReady: false` at `:502` | source-verified | Confirmed |
| Controller fault is separately serviced | `greenhouse-climate.ts#serviceGreenhouseClimate` | source-verified | Confirmed |

## Full trace

1. **Public tool** - `repair_structure` (domain `machinery`).
2. **Schema** - `structureId`, `conditionGain`.
3. **Handler** - finds the structure in `state.structures`, requires `structure.constructReady === true` plus a completed `construct` order bound to a delivered loader.
4. **Engine mutation** - `applyStructureConditionWrite`, storm-damage decay, `constructReady: false`.
5. **Scheduler/Night** - none for this path.
6. **Observation** - returns condition, cost, net NAV.
7. **Ledger/NAV** - `repairs`/`cash` debit from the full-condition basis.
8. **Invariants** - structure condition bounded.

## Source-verified specifics and gaps

- The protected structure is a real `state.structures` record, so the same repair path that fixes a barn fixes a greenhouse.
- A faulted climate controller is repaired through `manage_greenhouse action=service`, not `repair_structure`; the prompt's stage-7 wording conflates the two, but both are reachable.
- No double-mint path was found: the cost basis is the stable full-condition value and a second claim in the same tick finds `constructReady: false`.
