# Fuel-reserve-gating farmer

Audit of FarmBench's **fuel → tank reserve → delivery → ledger** loop through the
public tool surface and a fixed-seed (`--seed 1`) dispatcher. The lens is narrow:
do burn, the 5 L reserve floor and delivered-fuel pricing gate field work and
post to the ledger rather than being display-only?

Prompt: `prompts/extra-prompts/interaction/12-fuel-reserve-gating-farmer.md`.

## Verdict

**Ready — the fuel loop is live, settles correctly, and every audited seam is
fixed and regression-tested.** Tank level, capacity, reserve, yard stock and
delivered quote are published (`probe-01`); a yard `refuel` quote matches the
ledger debit and lands as a diesel lot next morning (`probe-02`);
`machineFuelBurnL` really draws the tank each work tick (`probe-03`);
`FUEL_TANK_RESERVE_L` is a real floor and pre-flight gate, not a dead constant
(`probe-03`); and no litre is expensed twice — the on-board tank regime recognises
cost at refuel and posts only wear at burn (`probe-04`).

Findings fixed in the current tree (see
[findings-and-fixes.md](findings-and-fixes.md) Implementation status):

- **F1 (high)** — dry-tank recovery now shares the activation fuel authority:
  `get_work_order_resume` returns `allowed: false` with `decisionCode:
  FUEL_EMPTY` and `resume_work_order` refuses the same order with `FUEL_EMPTY`
  (`probe-03`).
- **F2 (medium)** — a yard `refuel` with no diesel on hand returns
  `FUEL_DELIVERY_SCHEDULED` with `pendingDeliveryL` and `enablingTool: refuel`
  instead of `OK` with 0 L (`probe-02`).
- **F3 (medium)** — the `category: 'fuel'` financial report rolls both `fuel`
  and `fuel_expense` into one fuel line.
- **F4 (medium)** — the tillage `fuelMultiplier` (no-till 0.05×) now scales the
  physical tank draw through the shared burn helper.
- **F5–F8 (low)** — `buildObservation` publishes an advisory
  `v6.fuel.projection` and a top-level `fuel` alias; the observation diesel
  quote includes the catalog base; TMR-mixer burn posts fuel/cash without an
  inventory credit.
- **F9–F10 (low)** — tankless burn prices without a delivery fee, and
  `get_machinery_status` publishes `fuelReserveL: null` for tankless machines.

## Evidence summary

| Check | Result | Evidence |
|---|---|---|
| Tank / capacity / reserve / stock / quote published | yes | `probe-01` |
| Delivery quote = ledger debit, arrives next morning | yes | `probe-02` |
| Bulk tiers 500 L=2%, 1000 L=5%, no stacking | yes | `probe-02`, `probe-05` |
| Burn reduces the physical tank by hours × rate × uplift | yes (77.66 L for 4.997 h @ 14 L/h = +11% uplift) | `probe-03` |
| Reserve floor caps burn at 5 L; `FUEL_RESERVE_LOW` fires | yes | `probe-03` |
| Pre-flight fuel gate | yes (`FUEL_RESERVE_INSUFFICIENT`, `FUEL_EMPTY`) | `probe-03` |
| Dry-tank pause + recovery | pause yes; recovery refused `FUEL_EMPTY` with `enablingTool: refuel` (F1 fixed) | `probe-03` |
| Burn forecast published | yes (`v6.fuel.projection`, top-level `fuel` alias) | `probe-01` |
| Empty-yard yard refuel | `FUEL_DELIVERY_SCHEDULED` + `pendingDeliveryL` (F2 fixed) | `probe-02` |
| Fuel cost roll-up | category `fuel` includes `fuel` + `fuel_expense` | `findings-and-fixes.md`, regression test |
| On-board tank burn is not expensed twice | yes | `probe-04` |
| `fuelDeliveryCostCents` live and exact | yes | `probe-02`, `probe-04` |
| Year-scale fuel evidence | limited to committed reference artifact (0 fuel fields) | `probe-06` |

## Report contents

- [verification.md](verification.md) — method, evidence classes, anchor resolution, probe index, limits
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact file/symbol fixes
- [01-orientation.md](01-orientation.md) — what the agent can see before committing work
- [02-quote-and-delivery.md](02-quote-and-delivery.md) — quote, bulk tier, prepaid delivery, arrival
- [03-burn.md](03-burn.md) — real per-operation tank draw
- [04-reserve-floor.md](04-reserve-floor.md) — the 5 L floor and its consumers
- [05-work-gating.md](05-work-gating.md) — dry-tank gating, pause and recovery
- [06-cost-posting.md](06-cost-posting.md) — ledger chain and double-expense check
- [07-economy.md](07-economy.md) — bulk buying, reserve management and throughput
- [08-evidence-and-settlement.md](08-evidence-and-settlement.md) — seed-1 settlement trace and reference artifacts

## Probes

| Probe | What it shows |
|---|---|
| `probes/probe-01-orientation.seed1.ts` | `get_machinery_status` / `get_inventory` / `get_observation` fuel fields; advisory burn forecast |
| `probes/probe-02-quote-delivery.seed1.ts` | quote ladder, ledger posting, next-morning lot, pump price, shortfall schedules delivery |
| `probes/probe-03-burn-reserve-gating.seed1.ts` | `FUEL_EMPTY`, `FUEL_RESERVE_INSUFFICIENT`, dry pause, gated resume, real burn |
| `probes/probe-04-cost-posting.seed1.ts` | full prepaid→inventory→fuel_expense chain; burn posts wear only |
| `probes/probe-05-economy.seed1.ts` | bulk discounts, yard capacity, tank fill clamp, pump spread |
| `probes/probe-06-settlement-evidence.seed1.ts` | fuel-driven decision cycle and seed-1 reference artifact inspection |

## Method

- Evidence classes: `source-verified`, `runtime-probed` (`--seed 1` dispatcher),
  and `reference-artifact` (`docs/reference/scripted-year-baseline.json`).
- Every finding cites a file/symbol live-caller chain and/or a `--seed 1` probe.
- A full 365-day live year was not run (≈10 s+ per simulated day). Year-scale
  evidence is limited to the committed reference artifact, which carries no fuel
  fields; see [verification.md](verification.md).
- Probe state injections (tank litres, condition) are disclosed in each probe
  header and are used only to reach a gate in one phase; all readings come from
  public tool calls.
