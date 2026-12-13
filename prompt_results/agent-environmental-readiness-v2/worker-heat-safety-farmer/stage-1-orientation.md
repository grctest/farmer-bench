# Stage 1 - Orientation

Does `get_safety_status` expose certifications, coverage, incidents and the enabling tools?

## Public surface

| Tool / read | Location | Phase |
| --- | --- | --- |
| `get_safety_status` | `src/farmbench/tools/registry/observe.ts#observeToolEntries` (order 56) | `*` |
| `buy_ppe` | `src/farmbench/tools/registry/compliance.ts` (order 97) | `M/A/E` |
| `get_labour_compliance_status` | same file (order 98) | `*` |
| `train_worker` | `src/farmbench/tools/registry/labor-training.ts` (order 95) | `M/A/E` |
| `set_workers_comp` | `src/farmbench/tools/registry/labor-payroll.ts` | `M/A/E` |
| `get_wellbeing_status` / `get_owner_status` | `registry/observe.ts`, `wellbeing-system.ts#ownerStatusPayload` | `*` |

## What the design docs promise

`lat.md/environmental-systems.md#Worker safety`: `get_safety_status` exposes required
certifications, worker coverage, incident count and recent safety/regulatory notices. The
Night hazard is `baseRate × 0.5 (certified) × (1 + fatigue/100) × ppeFactor`, heat adds 8% per
degree above 32 C, and ergonomic strain starts beyond six hours. `lat.md/compliance-trade.md
#Employment compliance and PPE` covers PPE and certification requirements.

## Source trace

- `get_safety_status` returns: `hazards` (= `state.safety.incidents`), `ppeStock`, the
  `ppeStatus` allocation, `heatFactor` (from `weatherForRunDay(...).tMaxC`), `strainExposure`
  per worker from `workerStrainExposure`, a single `enablingTool: 'buy_ppe'`,
  `requiredCertifications` (the four published certs), each worker's role and held certs, and
  `recentNotices` filtered to `SAFETY_INCIDENT`, `ROAD_RESTRICTED`, `LABEL_VIOLATION`,
  `REGULATORY_BLOCK`.
- `get_labour_compliance_status` adds filings, obligations, PPE lines and the hazard factor.
- `buy_ppe` adds stock through `buyPPE` (no caller-declared protection flags).
- `train_worker` grants skill or runs a paid seeded exam via `attemptCertification`
  (`workforce.ts`), with bounded attempts and a retry cooldown.

## What works

- Required certifications, per-worker held certifications, PPE lines and the current PPE
  hazard factor are all exposed and state-derived.
- `heatFactor` is exposed and resolved through the regime-aware weather reader.
- The PPE purchase is a real ledger cost and cannot set a hazard flag directly.

## What is broken or missing for an AI agent

1. **Worker injuries are invisible to the safety status (High).** `hazards` is
   `state.safety.incidents`, which is only incremented by infrastructure events
   (`recordSafetyIncident` from storage explosions and bale-fire spread). The Night
   worker-injury roll increments a local `injuries` counter that is written into
   `labourManagement` only when a prior management record exists (`labor-system.ts`), and
   `WORKER_INJURY` / `WORKER_COMP_CLAIM` notices are not in the `recentNotices` filter. The
   lens's own outcome is therefore absent from the orientation tool, and `hazards` mislabels
   an incident count.
2. **Missing enabling tools (Medium).** Only `buy_ppe` is offered. Nothing points to
   `train_worker`/`manage_workforce action=certify` for the spray or CDL certifications, to
   `set_workers_comp` for coverage, or to `manage_workforce action=specialty` for the spray
   hand.
3. **Strain exposure is a projection, not the day's exposure (Low).** `workerStrainExposure`
   uses `worker.shiftHours`, not the hours actually worked (which the Night roll derives from
   orders/pay).
4. **No heat threshold published (Low).** `heatFactor` is shown but not `HEAT_STRESS_TEMP_C`
   or the +8%/degree formula, and there is no worker heat alert in the observation (heat
   alerts exist only for livestock, `observe-alerts.ts`).

## How to fix

- Include worker injuries and comp claims in `get_safety_status` (read `labourManagement.
  injuries`/`compClaimsCents` and filter WORKER_INJURY/WORKER_COMP_CLAIM notices); rename
  `hazards` or split `infrastructureIncidents` from `workerInjuries`.
- Emit per-item enabling tools (`train_worker`, `set_workers_comp`, `manage_workforce`) beside
  `buy_ppe`.
- Feed actual worked hours into `workerStrainExposure`.
- Publish `heatStressThresholdC`, the formula and a worker heat alert with an enabling tool.
