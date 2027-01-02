# The mulcher (FarmBench individual-entity audit)

Static source audit for `prompts/plan-prompt/equipment-22-mulcher.md`.
Re-derived from the current tree on 2026-12-29.

## Verdict

**Fully enforced after implementation (2027-01-02).** All six findings from the
2026-12-29 audit are implemented and covered by paired positive/negative regressions in
`tests/unit/entity-readiness/equipment-mulcher.test.ts`; nothing in this report remains
open.

- **Technical support:** the catalog row, both operations (`mulch`, `terminate_cover`),
  acquisition (new/used/lease), configuration, 8 ac/h capacity, weather/wear/breakdown,
  repair-as-time, lay-up/cold exposure, cover termination N/residue, resale, auction,
  ledger settlement and invariants all resolve to live, called code. The mulcher is now
  a required mounted implement: a bare tractor is refused `IMPLEMENT_INCOMPATIBLE`
  (`configure_machine`) for both operations, binding the tankless mulcher alone fails
  closed with the same recoverable code, the overdue mulcher calibration debit settles a
  bounded 5% residue loss with a `MULCHER_UNCALIBRATED` notice, `terminate_cover` carries
  the `machine_operator` specialty, and `start_work_order.operation` publishes the
  discoverable `WORK_ORDER_OPERATIONS` enum naming both operations.
- **Economic result:** **not established** by this pass. No fixed-seed dispatcher probe was
  executed. Source arithmetic on the 40-acre opening field (see
  [13-profit-invariants-repeatability.md](13-profit-invariants-repeatability.md)) shows the
  `cover_mix` cash service credit (5,000 c/ac, once per field-year, i.e. 200,000 c on F-001)
  is below the 324,000 c/yr lease and far below the 1,200,000 c purchase; profitability
  therefore depends on how many acres a run can put into cover, which is not proven here.

## Fixed audit parameters

| Parameter | Value |
|---|---|
| Seed | no probe run; a fixed-seed probe would use `farmbench` / seed 1 explicitly |
| Ruleset | standard (`realism` default, 4 phases/day, 365-day horizon) |
| Opening scenario | default opening: `STARTING_CASH_CENTS = 10_000_000`, plots `F-001` 40 ac |
| Horizon | 365 days / 1,460 ticks |
| Starting fleet | no mulcher in `equipment.json#starting_fleet` |

## Evidence classes used

- `source-verified` — read from current `src/` and `lat.md/` in this pass (every claim below).
- `committed-artifact` — none relied on.
- `runtime-probed` — **none**; a minimal fixed-seed public-dispatcher probe was not
  executed and no live model provider was used.
- `historical` — prior reports were not used to establish current status.

## Stage index

- [01 — Identity, catalog and discovery](01-identity-catalog-discovery.md)
- [02 — Acquisition: cash, lease and used condition](02-acquisition-cash-lease-used.md)
- [03 — Work enabled and compatibility](03-work-enabled-compatibility.md)
- [04 — Best and worst field conditions](04-field-conditions.md)
- [05 — Settings and calibration](05-settings-calibration.md)
- [06 — Operation, capacity, buffers and refuel](06-operation-capacity-refuel.md)
- [07 — Wear, service and breakdown](07-wear-service-breakdown.md)
- [08 — Repair and parts](08-repair-parts.md)
- [09 — Winter lay-up and cold start](09-winter-layup-cold-start.md)
- [10 — Crop and enterprise interaction](10-enterprise-interaction.md)
- [11 — Resale, auction and NAV](11-resale-auction-nav.md)
- [12 — Failure modes and recovery](12-failure-modes-recovery.md)
- [13 — Profit, invariants and repeatability](13-profit-invariants-repeatability.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Findings summary

| Id | Severity | Finding |
|---|---|---|
| MULCHER-H-01 | High | `machineCapabilityVerdict` `mountedOperation` excludes `mulch`/`terminate_cover`, so a bare tractor binds and runs both without the mulcher |
| MULCHER-M-02 | Medium | `mulch` and `terminate_cover` are not discoverable from the provider schema (`start_work_order.operation` is `{not:null}`; description does not name them) |
| MULCHER-M-01 | Medium | `mulcherCalibrationLossPct` has no settlement consumer in `applyCalibrationConsequences` |
| MULCHER-L-01 | Low | `terminate_cover` is absent from `SPECIALTY_FOR_OPERATION` while `mulch` requires `machine_operator` |
| MULCHER-L-02 | Low | `FUEL_REQUIRED` refusal for an implement-bound `mulch`/`terminate_cover` order names `refuel`, but a mulcher has no tank to refuel (dead-end hint) |
| MULCHER-L-03 | Low | `display name` is `Mulcher`; residue-incorporation wording in the calibrate description claims a Debit that the settlement step never applies (same root as MULCHER-M-01) |

No Critical finding (no core-loop blocker, state corruption, harness crash or money mint)
was found in the source.
