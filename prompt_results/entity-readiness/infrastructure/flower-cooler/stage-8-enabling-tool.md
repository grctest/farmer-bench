# Stage 8 — The cooler as an enabling tool (flower cooler)

**Intent.** `availableToolsForState` and `buildObservation` disclose the cooler and downstream grade/sale tools require a working cooler.

| Gate | Current source | Result |
|---|---|---|
| Availability | `availableToolsForState` (`tools/registry.ts`) has no cooler precondition | Fail (F-C3) |
| Observation | `projectInfrastructureView` (`observe-views.ts` 1539-1637) has no cooler/capacity/setpoint/load projection | Fail (F-C3) |
| Sale gate | grade/sale tools reachable with warm, unstored bunches | Fail (F-C3) |

**Evidence matrix:** availability [source-verified F-C3]; observation [source-verified F-C3]; sale tools [source-verified F-C3].

**Findings:** F-C3 (High). This is the prompt's named High finding: a cooler that can be paid for but never gates a sale. **Fix:** `tools/registry.ts#availableToolsForState` predicate + `engine/observe.ts#buildObservation` via `projectInfrastructureView`. **Regression:** + (post-fix) sale with failed/absent cooler refused with named tool; - healthy loaded cooler permits grade-aware sale.
