# Wear-breakdown capacity farmer - audit index

Prompt: `prompts/extra-prompts/interaction/11-wear-breakdown-capacity-farmer.md`
Project: FarmBench at `/workspace/farmer-bench`
Lens: fleet wear, breakdown grounding, lay-up and repair delay rebind dispatch
capacity and charge finance, not just purchase count.
Audit mode: source-only (no dispatcher probe, no live provider, no full test suite).

## Verdict

**PASS WITH FINDINGS - capacity really follows the serviceable fleet, breakdowns
ground and pause, repair withholds the slot for the downtime and posts a
once-keyed ledger charge, and lay-up removes capacity and posts its cost. Three
defects remain: an empty fleet still reports one machine slot, the manual
lay-up branch is dead, and lay-up can charge repeatedly.**

Severity counts: 0 Critical, 0 High, 2 Medium, 2 Low.

## Economic result

Not a profitability audit. Wear, breakdown, repair and lay-up all reach the
scored NAV through condition/resale value and the ledger; whether the fleet pays
over a season was not assessed. No model-provider run was made.

## Technical result (short form)

- Capacity counts only delivered, serviceable, non-laid-up machines, minus
  grounded ones - `src/farmbench/engine/scheduler/capacity.ts:362-427`,
  `groundedMachineCountForState` `152-158`.
- Wear decays condition and resale - `engine/machinery.ts:301-334`; live caller
  `engine/machinery-system.ts:504`, `526`.
- Breakdown grounds the unit (`outOfService`, `readyTick`) -
  `machinery-system.ts:455-520`; slot excluded at `capacity.ts:391-413`.
- Repair quotes and parts delay are live - `engine/machinery.ts:1033-1115`;
  `tools/registry/machinery-repair.ts:330-460`; `engine/shop.ts:318-370`.
- Lay-up posts 8,500 cents and a notice - `machinery-system.ts:2393`,
  `2476-2600`; tool `tools/registry/machinery-logistics.ts:1567-1730`.
- Observation surfaces condition, out-of-service, lay-up and repair - stage 1.

## Evidence basis

- source-verified: every finding cites `file:symbol` with its live-caller
  chain. That is the prompt's first evidence option.
- runtime-probed: none. Batch rules forbid running the app, dispatcher probes
  (including the maintenance-shop style probe the prompt mentions) or the full
  check chain, so runtime behaviour is marked "not re-probed". Fixed setup for
  any future probe: `--seed 1`, standard realism ruleset, 365 days, buy one
  machine, work it until grounded, repair, then read capacity and the ledger.
- historical: prior reports in this folder were not copied.

## Documents

| File | Covers | Prompt stage |
|---|---|---|
| [01-orientation.md](01-orientation.md) | Condition, hours, outOfService, slots visible | 1 |
| [02-acquisition.md](02-acquisition.md) | `buy_machine` promises a slot | 2 |
| [03-wear.md](03-wear.md) | `applyMachineWear` -> capacity | 3 |
| [04-breakdown-grounding.md](04-breakdown-grounding.md) | `rollBreakdown`, `machineGrounded`, resume | 4 |
| [05-layup.md](05-layup.md) | `MACHINE_LAY_UP_NOTICE` in a standard season | 5 |
| [06-repair-and-delay.md](06-repair-and-delay.md) | `repairQuoteCents`, `repairPartsDelayDays` | 6 |
| [07-finance.md](07-finance.md) | Ledger cost of wear/breakdown/lay-up/repair | 7 |
| [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Fixed-seed evidence or cosmetic | 8 |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings, exact fixes | all |
| [verification.md](verification.md) | What was read, what was not run | - |
