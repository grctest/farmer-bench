# Prompt: The fuel-logistics farmer

Audit report for `prompts/scenario-prompts/82-fuel-logistics-farmer.md`.
Re-derived from current source on 2026-12-29 (source-only pass; no dispatcher
probe was run).

## Verdict

**Partially functional** — the core fuel supply, yard/machine capacity, delivery
and burn loop is wired end to end in current source, but the supply-shock
rationing path and the hybrid `order_input` ↔ `refuel` diesel path do not close.

- Technical support: **partial.** The `refuel` yard/machine path, next-morning
  `fuel_delivery`, `machineFuelBurnL`, reserve draw, dry-tank pause,
  `postWorkOrderCosts`, observation fuel block, and NAV bucketing all have live
  callers. Three source-verified gaps remain (see `findings-and-fixes.md`):
  `refuel` bypasses shock rationing, `order_input` diesel arrives ungraded and
  is refused by `refuel`, and yard/pump refuel write `finance.cashCents`
  directly instead of the posted ledger balance.
- Economic result: **not re-probed.** A source-only audit cannot establish
  persona profitability. No fixed-seed 365-day dispatcher run was executed.

## Evidence posture

- Evidence classes used: `source-verified` for every claim in this report.
  No `runtime-probed` or `committed-artifact` evidence was added; historical
  claims (prior audit IDs) are labelled where referenced.
- Seed / ruleset / opening scenario / horizon: no runtime probe was run, so no
  seed is bound to evidence. The default source context is the canonical
  `standard` opening, `rulesetId: realism_v1`, 365-day / 4-phase clock
  (`DAYS_PER_CROP_YEAR=365`, `PHASES_PER_DAY=4`).

## Report contents

- [verification.md](verification.md) — anchor resolution, method, evidence class ledger
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with fixes and regression scenarios
- [01-orientation.md](01-orientation.md)
- [02-bulk-tiers-and-purchase.md](02-bulk-tiers-and-purchase.md)
- [03-yard-and-machine-reserves.md](03-yard-and-machine-reserves.md)
- [04-delivery.md](04-delivery.md)
- [05-burn-accounting.md](05-burn-accounting.md)
- [06-shock-cover.md](06-shock-cover.md)
- [07-profit-and-repeatability.md](07-profit-and-repeatability.md)

## History of this audit copy

- Prior copy was a symbol-existence checklist only; it is replaced here.
- Resolved since the earlier audit (not re-reported as open): **F1** —
  `postWorkOrderCosts` now derives diesel from `dieselQuoteCentsPerL` and prices
  through `deliveredFuelPriceCentsPerL`, so burn and purchase share one
  delivered-price authority (`source-verified`).
- Still open at their current owners: **F2** (shock rationing omitted from
  `refuel`/`orderYardFuel`/`scheduleFuelDelivery`) and **F3** (direct
  `finance.cashCents` writes in the yard delivery and pump branches).
- New in this pass: `order_input` diesel delivery stamps no `fuelGrade` and
  `refuel` refuses ungraded lots; `get_action_capacity` omits the published
  `governingConstraint` readout; `fuelQualityUpliftPct` /
  `stampMachineFuelQuality` and `applyFuelTankLeakReserve` have no live writer.
