# Stage 9 — Operator duties and interactions with crops, herds, machines and stakeholders

Operator work reaches real engines: plant/spray/harvest orders change crop state, hauling moves inventory, machine setup is gated by `checkMachineConfigure`, and cold starts delay or refuse the first job. Observations report skill, certs, fatigue, hours, calibration and blocked work.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Machine configure | `checkMachineConfigure` (`machinery.ts:885`) called by `machinery-configure.ts:225` and activation (`registry-work-order-activation.ts:1482`) |
| Cold start / service / fuel | `scheduler/machine-capability.ts:235-310` |
| Calibration state | `machinery-system.ts:997-1035` (fuel uplift), `1229-1350` (application error) |
| Crop effects | work-order operations complete through `crop-completion*.ts` and `harvest*.ts` |
| Haul inventory | haul work orders settle through `harvest-logistics.ts`/elevator paths (stage 12 scope) |
| Observation | workforce status: skill, certs, specialty, fatigue, hours, wage, no-show risk, calibration readouts (`observe.ts` labour block) |
| Operator vs contractor | contractor work is a separate `CONTRACTOR` operator (`labor-system.ts:608`), never conflated |

## Trace

- Public action: `activate_work_order`, `get_workforce_status`, `get_action_capacity`.
- Handler/engine: scheduler, machinery, crop engines.
- Engine mutation: crop stand/quality/yield, inventory, machine wear/fuel.
- Scheduler/Night: tick progression, calibration settlement.
- Persisted state/invariants: `workOrders`, machines, inventory.
- Observation/alert: calibration notices, machine status.
- Ledger/NAV: input use, harvest value.
- Evidence: source-verified.

## Findings

- **OPE-05 (Low):** the audit contract still cites the calibration/cold-start seam as if it were in the scheduler, while the live split is `scheduler/machine-capability.ts` (pre-bind refusal) plus `machinery-system.ts` (application consequences); citation drift only.

## Verdict

**Fully functional.**
