# Stages 1-3: identity, assignment quality, skills and certification

Covers section-3 stages 1-3 for the `logistics` driver.

## Evidence matrix

| Stage | Public tool / action | Registration / availability | Handler | Engine mutation | Scheduler / Night | Persisted state | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | `hire_worker role=logistics` | `laborToolEntries` | hire handler | appends `WorkerState` | wage band at hire | `labour.workers`, `workerSeams` | role/wage echo | hiring fee -> `labor`/cash | `labour-management.ts#ROLE_WAGE_BAND`, `catalog/data/labour/labour.json:20-23` | source-verified |
| 1 | `haul_load` | `logisticsToolEntries` order 18 | haul handler | creates haul work order + activates operator | `activateOperationWorkOrder` -> `operatorQualifiedForOperation` | `workOrders`, `scheduled`, inventory | `queuedHauls`, `cdlExemptMiles` | freight -> `marketing`/cash | `tools/registry/logistics.ts:939-1256` | source-verified |
| 2 | CDL/exemption gate | scheduler dispatch + activation | `cdlGateForHaul` | none (accept/refuse) | `operatorQualifiedForOperation` | worker certs, seam exempt miles | `REGULATORY_BLOCK` reasons | n/a | `task-assignments.ts:214`, `:306-348`, `scheduler/index.ts:376-389` | source-verified |
| 2 | payload/GVW/axle gate | haul_load + activation + dispatch | `haulLoadGate`, `haulComplianceVerdict` | none (accept/refuse) | dispatch | order bushels, month, catalog payload | `PAYLOAD_EXCEEDED`, `GVW_BREACH`, axle code | no freight on rejection | `crop-haul.ts:384-449`, `scheduler/index.ts:431-502` | source-verified |
| 3 | `train_worker`, `manage_workforce action=certify` | labor / workforce | `trainWorker`, `attemptCertification` | skill +0.1 or cert (`cdl`, `equipment_training`) | n/a | `WorkerState.skill`, `certifications` | result codes | $125 / $60 exam | `workforce.ts:970-1124`, `labour-management.ts:114-120` | source-verified |

## Trace notes

- **Role and band.** `WorkerRole` includes `logistics` (`labour-management.ts:123-128`);
  `ROLE_WAGE_BAND.logistics = 'logistics'` (`:139-145`); the catalog publishes
  `1700-3000` c/hr (`labour.json:20-23`), distinct from livestock `1600-2800`, field `1500-2600`
  and machinery `1800-3200`. `hire_worker` rejects an out-of-band wage (`tools/registry/labor.ts:440-484`).
  This is a hired worker, not a CONTRACTOR booking.
- **Skill gate.** Hauling requires `HAUL_MIN_SKILL = 0.5` (`scheduler/index.ts:189`, `:376-377`),
  and `workerSkillFactor` scales skill-sensitive settlement (`workforce.ts:1127-1146`).
- **CDL/exemption.** `cdlGateForHaul` requires a CDL only when
  `!haulWithinCdlExemption(distanceKm, exemptMiles)`; `FARM_CDL_EXEMPT_MILES = 150`
  (`task-assignments.ts:214`, `:306-348`). Hired hands use the seam value or 150
  (`scheduler/index.ts:382`); hire-time `cdlExemptMiles` is discarded and echoed back
  (`tools/registry/labor.ts:562-569`, `:648-650`), so a caller cannot forge a wider exemption.
- **The role is not the haul authority.** `SPECIALTY_FOR_OPERATION.haul = 'machine_operator'`
  (`scheduler/index.ts:249`), and `operatorQualifiedForOperation` refuses any hand lacking that
  specialty (`:330-358`). A `logistics` worker without a `machine_operator` specialty cannot drive;
  any `machine_operator` hand can, regardless of role. See LG-01.

## Stage verdicts

- Stage 1: **Partially functional** (role/band real; role has no operational identity for hauling).
- Stage 2: **Partially functional** (gates real and specific; soybean weight understated - LG-02;
  inconsistent axle code - LG-03).
- Stage 3: **Fully functional** (source-verified skill floor, training and CDL certification).
