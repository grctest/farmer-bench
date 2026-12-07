# Advanced-reproduction farmer audit

Persona: assisted-breeding technician. Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days, `standard` herd detail assumed (the prompt's `realism_v1` cohort/individual distinction was not executed). Runtime **not re-probed**.

## Overall verdict

**Partially functional**

Protocol booking, Night timed-AI resolution, seeded conception, gestation and calving all have live source paths, but the provider-facing schema does not admit the handler's own argument names, transfer records are written on the recipient only and are unbounded, and the embryo-transfer forecast row clamps a late-year due date.

## Technical vs economic result

- Technical support: **Partially functional**. `schedule_sync_protocol` and `transfer_embryo` have registered handlers and real engine mutations; the schema/record gaps are material.
- Economic result: **Not verifiable**. No 365-day run; conception rates and fees are source constants only.

## Stage index

| Stage | Document | Result |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](./stage-1-orientation.md) | Pass |
| 2 Protocol booking | [stage-2-protocol-booking.md](./stage-2-protocol-booking.md) | Pass |
| 3 Timed AI | [stage-3-timed-ai.md](./stage-3-timed-ai.md) | Pass |
| 4 Embryo transfer | [stage-4-embryo-transfer.md](./stage-4-embryo-transfer.md) | Partially functional |
| 5 Alerts | [stage-5-alerts.md](./stage-5-alerts.md) | Pass |
| 6 Calving | [stage-6-calving.md](./stage-6-calving.md) | Pass |
| 7 Profit | [stage-7-profit.md](./stage-7-profit.md) | Not verifiable |

- [findings-and-fixes.md](./findings-and-fixes.md)
- [verification.md](./verification.md)

## Finding counts

- Critical 0, High 1, Medium 2, Low 1.
