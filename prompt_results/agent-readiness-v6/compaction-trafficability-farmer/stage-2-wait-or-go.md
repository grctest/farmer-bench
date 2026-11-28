# Stage 2 — Wait-or-go

**Stage verdict:** Partially functional. **Evidence class:** source-verified (current `src/` read). Runtime: **not re-probed** (no operator authorization for a dispatcher probe).

## Evidence matrix (prompt section-3 gate check)

| Gate | Status | Evidence | Label |
| --- | --- | --- | --- |
| Exposed | Partially functional | tools/registry/field-work.ts#fieldWorkToolEntries + scheduler registry; schema: trafficOverride:true explicit path; default refusal/pause on untrafficable ground | source-verified |
| Reachable | Partially functional | *; M/A/E mutation | source-verified |
| Executed | Partially functional | maybeActivateCropWorkOrder, runScheduler (engine/scheduler/index.ts); Night caller: Work-order scheduler | source-verified |
| Effective | Partially functional | Default refusal/pause; override adds priced mud wear/fuel; activate_work_order/resume recovery | source-verified |
| Observable and recoverable | Partially functional | Notice enablingTool activate_work_order; source symbols: tools/registry/field-work.ts#fieldWorkToolEntries + scheduler registry | source-verified |
| Settled and durable | Partially functional | Extra mud wear/fuel ledger posting; state/invariants: Trafficability + order state persisted | source-verified |
| Repeatable and economical | Partially functional | planting/harvest crop paths check trafficable with override (field-work.ts:156); spray_field validates label/timing/scouting/window separately (CT-01). trafficOverride is accepted with no state-based severity bound (CT-02). source-verified. | source-verified |

## Complete end-to-end trace

| Aspect | Current value (exact source symbol where named) | Label |
| --- | --- | --- |
| Public tool / action | plant_field (*), harvest_field (*), spray_field (M/A/E), start_work_order (M/A/E) | source-verified |
| Exact schema (aliases / required / alternatives) | trafficOverride:true explicit path; default refusal/pause on untrafficable ground | source-verified |
| Registration entry (exactly one) | tools/registry/field-work.ts#fieldWorkToolEntries + scheduler registry | source-verified |
| Availability predicate | *; M/A/E mutation | source-verified |
| Handler | maybeActivateCropWorkOrder, runScheduler (engine/scheduler/index.ts) | source-verified |
| Engine mutation | Default refusal/pause; override adds priced mud wear/fuel; activate_work_order/resume recovery | source-verified |
| Scheduler / Night caller | Work-order scheduler | source-verified |
| Persisted state and invariants | Trafficability + order state persisted | source-verified |
| Observation / alert | Notice enablingTool activate_work_order | source-verified |
| Ledger / NAV settlement | Extra mud wear/fuel ledger posting | source-verified |
| Exact source symbol and evidence class | All claims above re-derived from current `src/` this session; no runtime success claimed | source-verified |

## Trace narrative

planting/harvest crop paths check trafficable with override (field-work.ts:156); spray_field validates label/timing/scouting/window separately (CT-01). trafficOverride is accepted with no state-based severity bound (CT-02). source-verified.

## Findings touching this stage

- **CT-01 [Medium, OPEN]** — Trafficability gate is not uniform across field operations
- **CT-02 [Medium, OPEN]** — trafficOverride is caller-supplied with no state-based severity bound

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
