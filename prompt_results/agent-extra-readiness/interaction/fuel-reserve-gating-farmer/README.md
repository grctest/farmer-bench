# Fuel-reserve-gating farmer audit

Lens: fuel burn, tank reserve and delivery costs gate field work and post to
the ledger rather than being display-only.

## Overall verdict

**Partially functional -> Partially functional (unchanged; runtime not re-probed).** The core is
live: on-board tank burn is drawn against a real reserve floor, work activation
refuses a dry tank, the scheduler posts fuel cost from litres burned at the
delivered price, and bulk tiers price yard deliveries. Defects break the
settlement story: a fractional yard shortfall can throw out of
`fuelDeliveryCostCents`, the pump/burn paths post two parallel fuel
accounting tracks that credit diesel inventory the pump purchase never
debited, and the pump path can post fractional cents into the integer-only
ledger (NEW-01).

Technical result: gating and burn are wired; refuel settlement has an error
path and an accounting inconsistency. Economic result: bulk buying does lower
the per-litre price, but the NAV effect of the double fuel track is not
reconciled.

Enhancement pass: confirmed 2, corrected 0, invalidated 0, new 1 (NEW-01, High).

## Index

- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-quote-and-delivery.md](stage-2-quote-and-delivery.md)
- [stage-3-burn.md](stage-3-burn.md)
- [stage-4-reserve-floor.md](stage-4-reserve-floor.md)
- [stage-5-work-gating.md](stage-5-work-gating.md)
- [stage-6-cost-posting.md](stage-6-cost-posting.md)
- [stage-7-economy.md](stage-7-economy.md)
- [stage-8-evidence-and-settlement.md](stage-8-evidence-and-settlement.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Fixed evidence setup

Seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime marked **not re-probed**.
