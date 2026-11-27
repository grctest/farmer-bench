# Findings and fixes — Milker

Evidence classes: every finding is **source-verified** unless marked otherwise. No runtime probe was executed; nothing here is claimed as runtime-probed.

| ID | Severity | Finding | Source evidence |
|---|---|---|---|
| MK-01 | High | Specialty persists on `workerSeams.specialty`, not on `WorkerState` as the prompt states. | `engine/workforce.ts:930` |
| MK-02 | Medium | Milking cadence (2–3/day) and parlor rate are real, but missed-milking worker alerts are not consolidated into `buildObservation`. | `engine/dairy-operations.ts:62; observe.ts:2280` |
| MK-03 | High | Night −12 recovery is conditional; a working/overtime milker may not recover. | `labor-system.ts:1015-1025` |
| MK-04 | Medium | Night settles to `wagesPayableCents`; cash only via `pay_payroll`; no separate milker band. | `labor-system.ts:1052` |
| MK-05 | High | No fixed-seed 365-day run authorized; milker profitability unprobed. | `source-only` |

## Fix proposals and regression scenarios

- **MK-01** — Fix: Correct doc to cite workerSeams. Positive regression: `manage_workforce` specialty writes the seam. Negative regression: No `specialty` field on WorkerState.
- **MK-02** — Fix: Add a parlour-crew observation view. Positive regression: A missed milking appears in herd state. Negative regression: No phantom milk lot is minted.
- **MK-03** — Fix: Apply recovery unconditionally to surviving hands. Positive regression: An 11h milker sheds 12 fatigue. Negative regression: An injured milker stays unavailable.
- **MK-04** — Fix: Document two-phase settlement. Positive regression: `pay_payroll` debits cash once. Negative regression: Zero payable posts nothing.
- **MK-05** — Fix: Authorize a seeded probe. Positive regression: Seeded run reaches terminal state. Negative regression: Guard paths fail safely.
