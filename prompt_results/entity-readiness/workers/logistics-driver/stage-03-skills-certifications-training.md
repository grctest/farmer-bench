# Stage 3 - Skills, certifications and training

Stage verdict: **Partially functional**.

Skill is real, training raises it and the haul operation enforces a floor and a specialty. A CDL
can be earned and persisted, but the gate that would require it can never fire, and a caller cannot
forge it.

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| Skill | `WorkerState.skill` ([[src/farmbench/engine/labor.ts#WorkerState]] 76-90); `trainWorker` +0.1 capped at 2 (labour-management.ts:514-541). |
| CDL exam | `cdl` is a `CERT_EXAM_IDS` member ([[src/farmbench/engine/workforce.ts#CERT_EXAM_IDS]] 1148-1156); [[src/farmbench/engine/workforce.ts#attemptCertification]] posts 6,000 c and on pass appends the certificate to `WorkerState.certifications` (1100-1146). |
| Cannot forge | `hire_worker` rejects declared certifications at hire (labor.ts:505-522); `cdlExemptMiles` is discarded (588-596, 675-681); activation derives distance from the order destination (registry-work-order-activation.ts:545-575). |
| Exemption applied | `haulWithinCdlExemption(km, exemptMiles)` compares miles to the radius (task-assignments.ts:307-316). |
| Skill factor | [[src/farmbench/engine/workforce.ts#workerSkillFactor]] (1158-1178) feeds chore quality and milk/harvest settlement; haul dispatch uses the raw skill floor (`HAUL_MIN_SKILL`) and the specialty floor (machine_operator 0.6). |

## Findings

- **LOG-02 (Medium)** - the exemption is applied but is never exceeded: `HAUL_DISTANCE_KM` is
  12-42 km (task-assignments.ts:207-215; registry/logistics.ts:196-224), so `cdlRequired` is always
  false and the `cdl` exam is dead capability for the driver. No live writer sets
  `cdlExemptMiles` below the radius (only engine/test seams read it: scheduler/index.ts:391,
  registry-work-order-activation.ts:556-559).
- **LOG-04 (Medium)** - the effective haul floor is the `machine_operator` specialty (0.6), so the
  published 0.5 `HAUL_MIN_SKILL` is dominated; there is no logistics-specific specialty.
