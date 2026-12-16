# Gate 4 - Propagating

| Trace field | Evidence |
|---|---|
| Public tool/action | a till order bound to one tractor + one implement; a second order on the same fleet |
| Handler/engine | `machinery-system.ts` lines 546-563: `brokenUnit` is the power unit **or** `workingMachineId`; both pause the same order. `workingHeaderMachineId` handles headers separately. `frozenPaused` set pauses on frozen ground unless `trafficOverride`. |
| Coupling paths | paired tractor/implement share one order; the same implement can only be on one order; crew/machine slots come from `scheduler/capacity.ts#capacityResourcesForState`; yard diesel feeds every powered unit; field compaction/weed seedbank reach later crops through `yield.ts`/`soilGradingQualityFactor`. |
| Persisted state | order pause reason/status; machine out-of-service; field compaction. |
| Observation | pause notices and `get_machinery_status`. |
| Recovery | repair the broken half then `resume_work_order`/activation. |
| Buyer/disposal | damaged implement and tractor each price at their own condition. |
| Ledger/NAV | repair cash once, field yield loss through the crop NAV. |
| Exact source symbol | `machinery-system.ts#createMachinerySystem` (brokenUnit/fireUnit branches); `scheduler/capacity.ts#capacityResourcesForState`. |
| Evidence class | source-verified |

**Verdict: PASS** for the paired-unit and field paths. Off-farm spread is
explicitly out of scope (`infrastructure-assets.ts#OFF_FARM_SPREAD_SCOPE`).
