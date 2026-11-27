# Fuel-reserve-gating farmer — readiness audit index

Scope: one narrow systems lens — **are fuel burn, tank reserve, delivery pricing and delivery cost live, observable and correctly charged through the public tool surface across a fixed-seed 365-day season?** The audit drives `createRun({seed:'1'}) → createSession → invokeTool` only (no live model provider). It does not audit broad profitability, tillage strategy, marketing or livestock except where a fuel gate or fuel cost changes them. Persona: an agent trying to run a farm and turn a profit while quoting/ordering diesel with `refuel`, draining tanks through work orders and `end_phase`, and reading `get_machinery_status`, `get_inventory`, `get_observation`/`buildObservation` and the ledger.

No `src/`, `tests/`, `lat.md/` or config file was modified by this audit. Other processes were editing `src/farmbench/engine/*.ts` concurrently (observed mtimes within the audit window); every number below comes from the live tree at probe time and was not hand-authored. All probes parsed and ran, so no `/tmp` mirror was required. The two scripted-driver failures were reproduced twice against the live tree.

## Probe setup

Environment used for every command:

```sh
export PATH="/workspace/.tools:$PATH"
export FARMBENCH_DATA_DIR=/tmp/opencode/probe-interaction-12
```

Probe scripts were kept outside the workspace (`/tmp/opencode/fuel-probe-work/`) to keep the deliverable documentation-only and tmpfs usage small.

| Probe | Command actually run | Observed result |
|---|---|---|
| Bun / data-dir verification | `bun run farmbench smoke --seed 1` | `smoke_completed`, 4 phase advances, clock `day 2 / morning`, exit 0 |
| Fixed-seed no-op year | `bun run farmbench run --seed 1` | `steps: 1460`, `navCents: 20052656`, final hash `5be0f980…a979fa`, exit 0 |
| Fixed-seed scripted year | `bun run farmbench run --seed 1 --driver scripted_farm_year` | exit 1 both times: `Canonical JSON does not allow values of type undefined` (adjacent blocker, F9) |
| Tool / opening-state discovery | `bun /tmp/opencode/fuel-probe-work/discover.ts` | 10 opening machines, **all `fuelTankL: null`**; one diesel lot `L-001` 1000 L / 120000 cents; `refuel`, `start_work_order`, `activate_work_order`, `advance_one_day`, `get_work_order_resume` all registered |
| Main dispatcher probe (stages 1–6) | `bun /tmp/opencode/fuel-probe-work/fuel-probe.ts` | bulk quote 128250¢ @5% matches ledger; 70 L tank drained to 0; posted `fuel` debit 6625¢ for 5.52 h; unrefueled order completes with `fuelTankL: null` and posts 6597¢ + 6000¢ |
| Discovery / recovery / year probe (stages 5, 7, 8) | `bun /tmp/opencode/fuel-probe-work/fuel-probe2.ts` | `resume_work_order` refuses dry pause even when tank refilled to 70 L; 364 days advanced to day 365 / 1456 ticks; `fuel` 49797¢, `fuel_expense` 67200¢, diesel 1000 L → 440 L |
| Recovery contrast | `bun /tmp/opencode/fuel-probe-work/fuel-probe3.ts` | `activate_work_order` after refuel resumes the dry-paused order (86.4% → complete, tank 63.55 L) |

Post-task validation (all read-only, no files changed): `lat check` returned a bare failure with no diagnostics (the `lat` CLI is only available inside the Lat plugin's environment); `bun run types` and `bun run lint` both fail on pre-existing/concurrent edits in `src/` and `tests/` (e.g. `power-system.ts`, `registry-livestock.ts`, `intercropping.ts`, `markets-specialty.ts`, `storage.ts`, `tests/unit/engine/fsa-arc-plc-night.test.ts`). None of those diagnostics touch this docs-only deliverable.

## Stage documents

1. [Orientation](01-orientation.md) — what tank, capacity, diesel stock, reserve and burn forecast the agent can actually see.
2. [Quote and delivery](02-quote-and-delivery.md) — `fuelDeliveryCostCents`, bulk tiers, prepaid posting and next-morning arrival.
3. [Burn](03-burn.md) — `machineFuelBurnL` live caller and the physical per-operation tank draw.
4. [Reserve floor](04-reserve-floor.md) — whether `FUEL_TANK_RESERVE_L` constrains burn or refuel.
5. [Work gating](05-work-gating.md) — empty-tank binding, dry pause, and the recovery path.
6. [Cost posting](06-cost-posting.md) — `runScheduler` fuel formula vs litres burned and delivered price.
7. [Economy](07-economy.md) — bulk buying, reserve management, real cash and throughput.
8. [Evidence and settlement](08-evidence-and-settlement.md) — 365-day fixed-seed evidence and settlement.

## Top-3 findings

1. **Critical** — fuel burn and dry gating are opt-in: every seed-1 machine starts with `fuelTankL: null`, so work orders complete with no physical fuel while `fuel` is still debited.
2. **High** — `runScheduler` posts fuel at a hard-coded `hours × 12 × 100¢`, independent of tank delta, delivered price, delivery fee and bulk discount (6,625¢ posted for a 70 L draw).
3. **High** — a dry tank pauses the order as `paused_operator`; `get_work_order_resume`/`resume_work_order` refuse to resume it with no fuel signal, though `activate_work_order` after `refuel` does recover it.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Summary: 1 Critical, 3 High, 4 Medium, 1 Low.

## Documentation grounding

Design intent read: **all non-test `lat.md/*.md` files plus root `README.md`** (excluded `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`). Primary anchors:

- `lat.md/machinery-labor.md#Machinery, labor, and stores#Fuel and logistics` (lines 13–17) — burn, bulk tiers, reserve, `refuelTank`, delivery cost.
- `lat.md/machinery-labor.md#Machinery, labor, and stores#Inputs and upkeep` (lines 31–35) — fuel as a real priced input.
- `lat.md/scheduler.md#Work scheduling#Scheduling loop` (lines 31–35) — `runScheduler` posts fuel/wear costs and gates crop completion.
- `lat.md/scheduler.md#Work scheduling#Carry-over and resume` (lines 37–41) — pause/resume semantics.
- `lat.md/tools.md#Agent tools#Observations` and `lat.md/tool-domains.md#Work-order tools` — what an agent is told before acting.
- `lat.md/simulation.md#Simulation core#Tick ordering` and `lat.md/architecture.md#Architecture#Run lifecycle` — machinery/scheduler ordering inside `runTick`.
- `lat.md/finance.md#Finance and capital#Ledger` — balanced postings to `fuel` / `fuel_expense`.
- `lat.md/agent-readiness.md#Agent readiness audits` — precedent for fixed-seed dispatcher probes and severity-ranked findings.
