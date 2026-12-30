# Stage 1 — Orientation

**Question (prompt §3.1):** Does `get_safety_status` expose certifications, coverage,
incidents and the enabling tools?

## What the tool is

- `get_safety_status` (order 56, domain `observe`, phase `*`, read-only) is
  registered in [observe.ts:1548](../../../src/farmbench/tools/registry/observe.ts#L1548).
- It reads `state.safety.incidents` (published as `hazards`), `ppeStatus(state)`
  batch from [labour-compliance.ts:185](../../../src/farmbench/engine/labour-compliance.ts#L185),
  the regime-aware daily temperature via `weatherForRunDay`,
  `heatInjuryFactor` from [safety-system.ts:73](../../../src/farmbench/engine/safety-system.ts#L73),
  and per-worker `workerStrainExposure` from
  [safety-system.ts:42](../../../src/farmbench/engine/safety-system.ts#L42).
- Docs: [environmental-systems.md](../../../lat.md/environmental-systems.md#worker-safety)
  ("`get_safety_status` exposes required certifications, worker coverage, incident
  count, and recent safety and regulatory notices") and
  [compliance-trade.md](../../../lat.md/compliance-trade.md#employment-compliance-and-ppe).

## What works (runtime-probed, seed "1")

Probe: `probes/probe-orientation-heat.seed1.ts` → `.out`, `stage1`.

| Field | Empty farm | After `hire_worker W-1` | After `buy_ppe gloves ×1` |
|---|---|---|---|
| `hazards` | 0 | 0 | 0 |
| `ppeStock` | 0 | 0 | 1 |
| `ppe.factor` | 1 | 1 | 0.8 |
| `heatFactor` | 1 | 1 | 1 |
| `requiredCertifications` | 4 certs | 4 certs | 4 certs |
| `workers` | `[]` | `[{id:'W-1',role:'operator',certifications:[]}]` | same |
| `strainExposure` | `[]` | `strainRate 0.00016` | `strainRate 0.000128` |
| `enablingTool` | `buy_ppe` | `buy_ppe` | `buy_ppe` |
| `recentNotices` | `[]` | `[]` | `[]` |

- Certifications and coverage are exposed (the four published certs plus each
  employed worker's earned subset), PPE allocation and hazard factor update from
  real state, and strain exposure reacts to bought PPE.
- `get_worker_exposure` also exposes `incidents` and worker `exposure` plus capacity
  (`capacity.ownerHours`), which is the useful companion read for the agent.

## What is missing or misleading for an agent

1. **No coverage summary.** The tool lists workers with their certs but publishes no
   count (e.g. "1 of 2 certified for `equipment_training`"); the agent must derive
   it. The prompt asks for coverage explicitly.
2. **Incident count key is `hazards`, not `incidents`.** `get_worker_exposure`
   publishes `incidents` for the same state field; two names for one counter makes
   orientation error-prone.
3. **`enablingTool` is a single string** (`'buy_ppe'`). It never points at
   `manage_workforce` (certify), `schedule_safety_inspection`,
   `get_worker_exposure`, or `hire_worker`, so the tool cannot navigate the agent
   from a missing certification.
4. **Worker-injury notices are filtered out.** `recentNotices` keeps only
   `SAFETY_INCIDENT`, `ROAD_RESTRICTED`, `LABEL_VIOLATION`, `REGULATORY_BLOCK`
   ([observe.ts:1590](../../../src/farmbench/tools/registry/observe.ts#L1590)).
   `WORKER_INJURY` and `WORKER_COMP_CLAIM` never appear, and the Night injury roll
   never bumps `hazards` (see [04-assignment-gate.md](04-assignment-gate.md)).
5. **`strainExposure` uses scheduled `shiftHours`, not hours actually worked**
   ([safety-system.ts:61](../../../src/farmbench/engine/safety-system.ts#L61)).
   A worker who did zero hours still reports a full-shift strain rate.

## Fixes

- Add `incidents` (alias of `hazards`), `certificationCoverage` (per required cert:
  certified/employed), and `enablingTools: { ppe: 'buy_ppe', certify:
  'manage_workforce', inspection: 'schedule_safety_inspection', exposure:
  'get_worker_exposure' }` to the `get_safety_status` payload in
  `tools/registry/observe.ts#observeToolEntries` (order 56).
- Include `WORKER_INJURY` and `WORKER_COMP_CLAIM` in the `recentNotices` filter.
- Have `workerStrainExposure` take an optional `hoursWorked` (default
  `shiftHours`) so `get_safety_status` can pass the day's booked hours.

## Status

- Evidence class: `source-verified` + `runtime-probed`
- Probe: `probes/probe-orientation-heat.seed1.ts` (exit 0)
- Outcome: works; orientation gaps listed above (Low/Medium findings F1, F6, F7)

