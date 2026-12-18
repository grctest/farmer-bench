# Wear, breakdown and capacity — agent-readiness audit (re-run)

**Lens.** Fleet wear, breakdown grounding, lay-up and repair delay rebind dispatch
capacity and charge finance — not just purchase count. This audit asks whether that
narrow slice works end-to-end through the public tool surface and a 365-day season.

**Persona.** An AI agent on a fixed-seed (`--seed 1`) season that buys kit, watches
`get_action_capacity` and `get_machinery_status`, works the fleet through
`end_phase`/work orders, then repairs with `repair_machine`/`manage_shop`.

**Verdict: READY-WITH-GAPS.** The fleet is not cosmetic. Wear decays condition in a
live Night pass (`machinery-system.ts#createMachinerySystem`), grounding and
breakdown remove real slots (`capacity.ts#capacityResourcesForState`), paid repairs
and lay-up post real double-entry cost, and paused orders resume on repair. The
material gaps are: a breakdown itself posts **no** finance cost until the agent pays
for a repair; the capacity readout reports totals with no cause attribution; and the
lay-up seam has drifted from its documentation (an automatic Night charge the agent
cannot pre-price). All named helpers have live callers.

**Evidence labels used below**

- **source-verified** — read directly in this checkout, with the live-caller chain
  named.
- **doc** — cited `lat.md` design document guarantee.
- **runtime-probed** — none. Per operator instruction the fixed-seed dispatcher
  probe was **skipped**; runtime behavior was **not re-probed**, so every finding
  rests on static file/symbol evidence (file/symbol pair + live caller), not on a
  fresh `--seed 1` invocation. Committed probe *artifacts* are cited only as
  historical leads.

## Stage documents

| # | Stage | Document | Headline |
|---|-------|----------|----------|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Condition, hours, `outOfService`, `grounded`, `readyTick` and fleet slots are all readable; slot loss has no cause label. |
| 2 | Acquisition | [02-acquisition.md](02-acquisition.md) | `buy_machine` posts cost; a slot appears only when the machine is delivered and serviceable and stays bound to it. |
| 3 | Wear | [03-wear.md](03-wear.md) | `applyMachineWear` runs live and degrades NAV + work pace; slot count is binary until grounding. |
| 4 | Breakdown and grounding | [04-breakdown-and-grounding.md](04-breakdown-and-grounding.md) | `rollBreakdown`/`machineGrounded` remove the slot and pause orders; no cost posts at failure. |
| 5 | Lay-up | [05-lay-up.md](05-lay-up.md) | Notice and 8,500¢ cost are live in standard runs; the documented `layUpRequested` seam is dead. |
| 6 | Repair and delay | [06-repair-and-delay.md](06-repair-and-delay.md) | One quote authority charges the ledger and withholds the slot for the quoted days; four disclosed lead-time clocks can disagree. |
| 7 | Finance | [07-finance.md](07-finance.md) | Wear is a NAV write; lay-up, scheduled service and repairs are real ledger postings; breakdown is not. |
| 8 | Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Static evidence shows slots and cost move; no committed forced-low-condition wear→capacity probe exists. |

See [findings-and-fixes.md](findings-and-fixes.md) for the severity-ranked findings,
exact file/symbol fixes, and the "Resolved since prior audit" subsection.
