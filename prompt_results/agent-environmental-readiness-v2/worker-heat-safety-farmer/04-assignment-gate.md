# Stage 4 — Assignment gate and incident posting

**Question (prompt §3.4):** Does `evaluateWorkSafety` refuse uncertified
assignments and does `recordSafetyIncident` book a real loss?

## The gate

- `evaluateWorkSafety` ([safety.ts:72](../../../src/farmbench/engine/safety.ts#L72))
  maps task → required certification via `requiredSafetyCertification`
  ([safety.ts:99](../../../src/farmbench/engine/safety.ts#L99)):
  `spray` → licensed applicator (label violation), `pesticide_handling` →
  `wps_handler`, `equipment_operation` → `equipment_training`,
  `truck_transport` → `cdl` only when `cdlRequired`.
- Wired callers: work-order activation
  ([registry-work-order-activation.ts:426](../../../src/farmbench/tools/registry-work-order-activation.ts#L426)),
  `equipmentOperationSafetyGate`
  ([workforce.ts:318](../../../src/farmbench/engine/workforce.ts#L318)),
  `haulWithinCdlExemption`/`cdlGateForHaul`
  ([task-assignments.ts:322](../../../src/farmbench/engine/task-assignments.ts#L322)).
- `recordSafetyIncident`
  ([safety.ts:159](../../../src/farmbench/engine/safety.ts#L159)) increments
  `state.safety.incidents`, posts
  `SAFETY_INCIDENT_COST_CENTS = 5,000` to `professional_fees` vs `cash` (any shortfall
  goes to `accounts_payable`), and files a `SAFETY_INCIDENT` notice whose id is
  `NOTICE-SAFETY-{year}-{day}-{incidents}`.

## What the probe showed (seed "1")

Probe: `probes/probe-assignment-gate.seed1.ts` → `.out`.

**Pure gate table**

| task | uncertified | certified (all 4) |
|---|---|---|
| `spray` | `LABEL_VIOLATION` | `OK` |
| `pesticide_handling` | `REGULATORY_BLOCK` | `OK` |
| `equipment_operation` | `REGULATORY_BLOCK` | `OK` |
| `truck_transport` (cdlRequired) | `REGULATORY_BLOCK` | `OK` |
| `truck_transport` (no CDL needed) | `OK` | `OK` |

**Dispatcher flow**

- `activate_work_order` for a till order with uncertified W-1 →
  `REGULATORY_BLOCK { required: 'equipment_training', enablingTool: 'manage_workforce' }`.
- Forged `certifications: ['equipment_training']` on the same call → still
  `REGULATORY_BLOCK` (state-derived; caller flag ignored).
- Forged `ppe: 'gloves'` before certification → still `REGULATORY_BLOCK`.
- After certification but before PPE, `activate_work_order` with `ppe: 'gloves'` →
  `PPE_REQUIRED` with `ignoredArgs: { ppe: 'gloves' }`, `enablingTool: 'buy_ppe'`.
- After `buy_ppe gloves` → `OK` (order active, `ppeReady: true`).
- Unknown caller keys (`certifications`, `heatFactor`, etc.) are rejected by the
  dispatcher schema with `VALIDATION_ERROR` (`additionalProperties: false`).

**Incident loss posting (engine-level; no agent tool wraps it)**

- `recordSafetyIncident(state, { category: 'heat_stress', detail: '...' })`:
  `incidents 0 → 1`, `cash 9,986,550 → 9,981,550` (−5,000 c), one ledger posting
  `Safety incident: heat_stress` debit `professional_fees` 5,000 / credit `cash`
  5,000, and a `SAFETY_INCIDENT` notice.
- The resulting state surfaces on `get_safety_status`: `hazards: 1` and the notice
  in `recentNotices`.

## What is broken / missing for an agent

1. **No agent-facing caller of `recordSafetyIncident`.** In `src/` it is called only
   from `engine/infrastructure-assets.ts` (storage dust explosion line 2670 and bale
   combustion line 3192). There is no tool to report a worker incident, and the Night
   worker injury roll does not call it either — it emits `WORKER_INJURY` +
   `WORKER_COMP_CLAIM` only ([labor-system.ts:883](../../../src/farmbench/engine/labor-system.ts#L883),
   [labor-system.ts:1091](../../../src/farmbench/engine/labor-system.ts#L1091)).
   So `get_safety_status.hazards` ignores every heat injury.
2. **`recordSafetyIncident` posts to `professional_fees`**, not a labour/safety
   expense account; worth confirming against the chart of accounts if reporting on
   safety cost.
3. **The incident notice id is not once-keyed** (`NOTICE-SAFETY-{year}-{day}-{count}`);
   two incidents on the same day are distinguishable only by the incremented count.

## Fixes

- In `engine/labor-system.ts`, when `rolledInjury` is produced, increment the
  incident record too — either call `recordSafetyIncident(withInjury, { category:
  rolledInjury.kind, detail: ... })` or add a `state.safety.incidents` bump + a
  `SAFETY_INCIDENT` notice alongside `WORKER_INJURY`. Alternatively expose a
  `report_safety_incident` tool for the agent.
- Add `WORKER_INJURY` and `WORKER_COMP_CLAIM` to `get_safety_status`'s
  `recentNotices` filter (see Stage 1).
- Optionally route the incident cost to a dedicated `worker_safety` account.

## Status

- Evidence class: `source-verified` + `runtime-probed`
- Probe: `probes/probe-assignment-gate.seed1.ts` (exit 0)
- Outcome: gate works; incident posting is real but worker-injury blind (High F1)

