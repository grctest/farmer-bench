# 06 — Cost and NAV

## Scope

Is the lay-up cost settled correctly and balanced against the damage avoided?

## Expected contract

The storage-prep charge should be a real, exact ledger posting that reduces the farm's cash and profit as advertised, while the protected asset should retain its condition and resale value relative to an exposed machine. A rational agent should be able to compare the 8,500-cent cost to a measurable avoided loss.

Relevant design references: `lat.md/finance.md` (ledger and economic settlement), `lat.md/machinery-labor.md` (repair/machine value bases), and `lat.md/scoring.md` (NAV and outcomes). The audit read the finance and machinery sections in the required design corpus.

## What works

- `MACHINE_LAY_UP_COST_CENTS` is `8_500` in `src/farmbench/engine/machinery-system.ts`.
- A successful `lay_up_machine` call posts exactly:
  - debit `repairs` 8,500 cents;
  - credit `cash` 8,500 cents.
- The runtime probe confirmed the cash balance fell by exactly 8,500 cents for one machine and the repairs account balance increased by the same amount.
- The posting is balanced. The cost is not a silent notice or a cosmetic flag.
- The tool returns the exact cost and refuses with `INSUFFICIENT_FUNDS` when the caller cannot cover it.
- Stored machines avoid cold-exposure condition loss, which flows through `withRecomputedResale` to resale value and NAV.

## What is wrong

### 1. Automatic lay-up can charge without the tool's cash guard

The public tool checks `state.finance.cashCents < MACHINE_LAY_UP_COST_CENTS` before posting. The Night-pass `applyMachineLayUp` calls `applyEffects` directly and has no equivalent early refusal. In a cash-constrained state the automatic pass can post the same 8,500-cent debit for every eligible machine without returning an `INSUFFICIENT_FUNDS` result to the agent. That is a different policy from the tool and can create a surprise fleet-wide charge.

### 2. The cost is applied early and repeatedly across the season boundary

Because the automatic pass uses the calendar (day 1 and day 330), it can charge 8,500 cents per machine at the opening of a seed-1 year instead of at the agent's chosen pre-freeze time. The tool's own action is still priced, but the agent's decision is not the sole cause of the charge.

### 3. The free reversal distorts the cost picture

`draw_machine_from_layup` clears the stored state for 0 cents, while `unlay_machine` charges 8,500 cents. An agent that pays the storage-prep cost and then wants to work the machine on a warm day can recover it for free through one route and for another 8,500 cents through the notice-recommended route. That makes the cost and the correct follow-up action ambiguous.

### 4. Cost versus damage avoided is strong only when cover is unavailable

The cost is 8,500 cents per machine. The seed-1 no-shed 37-night arm lost 15.87 condition per machine, enough to register a substantial resale/NAV difference; the shed arm avoided all of that loss. Thus the cost is easily justified when a shed exists and the freeze is real. But with a valid shed and the automatic Night path, the agent is forced to pay 85,000 cents for the 10-machine opening fleet even on a day where `get_machinery_status` reports `freezing: false`. That makes the automatic charge look like a fixed seasonal tax rather than a decision with an avoided loss.

### 5. The published lens does not measure the cost path

The runtime lens probe returned a 349,952-cent NAV advantage for `stored` over `exposed`, but it was produced by a synthetic condition patch on one machine over one day. It did not debit `MACHINE_LAY_UP_COST_CENTS` or exercise the tool. It therefore cannot support a claim that the cost and benefit are balanced in a real year.

## Evidence

- `source-verified`: `MACHINE_LAY_UP_COST_CENTS`, ledger accounts/amounts in `layUpToolEntry` and `applyMachineLayUp`;
- `runtime-probed` (seed `1`): one machine lay-up moved cash 10,000,000 → 9,991,500 and repairs +8,500;
- `runtime-probed` (seed `1`, days 329–365): 10-machine protected arm repairs 85,000 vs no-shed 0, with material NAV/condition delta;
- `runtime-probed` (seed `1`): `draw_machine_from_layup` changed cash by 0 after lay-up, `unlay_machine` charged 8,500;
- `source-verified`: `runLensCounterfactual` path and the single-machine synthetic patch.

## Stage verdict

**The charge is real and balanced, but the economics are not cleanly attributable.** The ledger and NAV plumbing work, and protecting a machine can avoid significantly more than 8,500 cents per machine in a real freeze. The automatic no-cash-check path, day-1 application, and duplicate free reversal make it hard for an agent to reason about or trust the cost.

## Recommended fixes

1. Move all posting and cash checks into one exported `applyMachineLayUp` engine command, including the automatic caller, and surface `INSUFFICIENT_FUNDS`/deferred as explicit notices instead of forcing a charge.
2. Add a result/observation field that reports the expected avoided loss for the current weather, so the 8,500-cent price has a visible payback basis.
3. Resolve the `unlay_machine` versus `draw_machine_from_layup` policy: either make both free (return to service after paid lay-up), make both priced, or document why drawing out is free and stop pointing notices at the paid tool.
4. Add an actual fixed-seed ledger test that runs a tool-driven lay-up plus a cold-exposure window and reconciles `repairs` debit, cash credit, resale/NAV change, and avoided loss.

