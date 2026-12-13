# Stage 1 - Identity, role string and how the agent hires it

Stage verdict: **Fully functional** technically (Low-severity drift).

`logistics` is an exact `WorkerRole`, it resolves to the logistics band, and a hire creates a
normal `WorkerState`. The driver is a worker record, not a CONTRACTOR hauling service.

## Trace

| Step | Evidence (source-verified) |
|---|---|
| Role vocabulary | [[src/farmbench/engine/labour-management.ts#WorkerRole]] (124-130) includes `logistics`. |
| Band mapping | [[src/farmbench/engine/labour-management.ts#ROLE_WAGE_BAND]] (139-145) maps `logistics: 'logistics'`. |
| Band values | logistics `1700-3000`; field `1500-2600`; machinery `1800-3200`; livestock `1600-2800` ([[src/farmbench/catalog/data/labour/labour.json]] 3-24). Four distinct bands. |
| Hire | `hire_worker` validates the role list (349-357), looks up the band (438-456) and rejects `WAGE_OUT_OF_BAND` (487-496). |
| WorkerState | Created with `role`, `hourlyWageCents`, `shiftHours`, `employed: true` (632-651); `hireWorker` appends (labour-management.ts:18-23). |
| Availability | [[src/farmbench/engine/labor.ts#workerAvailable]] (470-484) passes for a fresh hire. |
| Market draw | [[src/farmbench/engine/labour-management.ts#hireMarketCandidate]] (717-770) - role-agnostic (LOG-08). |
| Not a contractor | Contractor hauling is booked through `hire-contractor`/co-op and settles via `settleDueContractorBookings` with `operatorId: 'CONTRACTOR'` (coop-system.ts:700-701); labor-system.ts:601-609 and scheduler/index.ts:1537-1545 exclude contractor hours from the worker seam. |

## Findings

- **LOG-08 (Low)** - the hire market is role-agnostic.
- **LOG-09 (Low)** - the band is a hire-time gate only; raises can exceed it.
