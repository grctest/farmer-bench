# Elevator buyer audit (Local elevator spot)

Entity: the `COUNTERPARTY.elevator`/`elevator-staff` buyer behind `spot_elevator`
("Local elevator spot"), its receiving slots, haul queue, scale/dockage and settlement.

## Overall verdict: Partially functional -> Partially functional (re-confirmed in the enhancement pass)

Enhancement pass: 4 confirmed, 0 corrected, 0 invalidated, 0 new. No runtime probe was
authorized; every disposition is source-verified.

- Technical support: booking, hauling, grading/dockage, settlement, replay guard and buyer standing
  are real and wired. Two gaps weaken the buyer relationship: `get_elevator_slots` reports available
  capacity without the farm's own bookings, and the buyer has no named person entity (only an
  abstract `elevator-staff` id).
- Economic viability: **Not verifiable from source alone.** Freight 185 c/km, 3 c/bu handling, 8 c/bu
  drying, queue idle 4,500 c/h and a -5%..+5% reputation price band are published, but no fixed-seed
  run was executed.

## Documents

- [stage-identity-relations.md](./stage-identity-relations.md) - stages 1-3.
- [stage-hours-slots-settlement.md](./stage-hours-slots-settlement.md) - stages 4-6, 9, 13.
- [stage-quality-interaction-failure.md](./stage-quality-interaction-failure.md) - stages 7-8, 10-12.
- [findings-and-fixes.md](./findings-and-fixes.md)
- [verification.md](./verification.md)

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.
