# 08 Evidence and settlement

**Question:** does a fixed-seed 365-day year produce observable evidence that
binding holds, or is it cosmetic?

**Contracts:** `lat.md/scheduler.md#Capacity` (capacity snapshot and dispatch
agree with `get_action_capacity`), `lat.md/scheduler.md#Work orders`
(settlement terms), `lat.md/validity-evidence.md` (evidence classes).

## What works

- The binding mechanism is observable at every step:
  - `get_action_capacity` and the observation `capacity` slice publish the live
    slot budget and queue depth;
  - `get_observation.workOrders` publishes `status`, `pausedReason`,
    `machineId`, `operatorId`, `seedSettled`, `seedExpenseCents` and queue
    fairness (`src/farmbench/engine/observe-views.ts` ~7330-7420);
  - `get_work_orders` and the notice stream expose
    `CAPACITY_SHORTFALL`, `SEED_INVENTORY_SHORTFALL`, `STALE_PAUSED_ORDER` and
    `MACHINE_UNLAID_UP` with enabling tools.
- The binding is not cosmetic in the live dispatcher: probe C shows a queue
  entry promoted on a tick, bound to a machine/operator, and settled once;
  probe B shows a bound order consuming seed and posting a balanced ledger
  entry; probe A shows a queued order holding seed untouched.
- Existing tests pin the mechanics:
  `tests/scheduler-capacity.test.ts`, `tests/unit/engine/capacity.test.ts`,
  `tests/unit/engine/enh-capacity-arbitration.test.ts`,
  `tests/unit/engine/enh-governing-constraint.test.ts`,
  `tests/unit/engine/p2-capacity-night-controls.test.ts`.

## Year-scale evidence (indirect)

- The committed seed-1 reference artifact
  `docs/reference/scripted-year-baseline.json` records:
  `kind: "reference-year-baseline"`, `schemaVersion: 2`,
  `driver: "scripted_farm_year"`, `ruleset: "standard"`, `days: 365`,
  `years: 1`, `seeds: ["1","2","3"]`.
- It is weak evidence for this lens: it is legacy-labelled
  (`ruleset: "standard"` vs the current `realism_v1` run config), has no
  `artifactHash`, and its seed-1 attempt records `harvestedCropLots: 0` and
  `profitCents: -23045970`. It contains no per-order capacity-binding counters
  or seed-settlement trace, so it cannot prove that binding held over a season.
- A full live 365-day dispatcher run was not performed: simulated days cost
  about 5 s each (a 3-day sleep took ~15 s), so a year is ~30 minutes per run.
  This limitation is recorded in [verification.md](verification.md).

## What is broken or missing

- There is no year-scale capacity-binding evidence artifact. A scripted-year or
  reference-year run that records `ordersQueued`, `ordersBound`,
  `seedSettledOrders`, `seedReversedOnCancel` and `unboundSlotViolations`
  would make the year-scale claim checkable.
- The reference baseline should be regenerated with a current ruleset and an
  `artifactHash` so year-scale evidence is not stale.

## Verdict

**Mechanism is real and observable; year-scale evidence is indirect and legacy.**
`source-verified`, `runtime-probed`, `test-verified`, `reference-artifact`.

