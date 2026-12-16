# Wear, breakdown and capacity - agent-readiness audit

Lens: fleet wear, breakdown grounding, lay-up and repair delay rebind dispatch
capacity and charge finance, not just purchase count.
Persona: an AI agent on a fixed-seed (`--seed 1`) season buys kit, watches
capacity and machinery status, works the fleet, then repairs through
`repair_machine`/`manage_shop`.

**Verdict: READY-WITH-GAPS.** Wear, breakdown, grounding and repair are all
live: condition decays in the Night pass, broken units leave the serviceable
fleet, capacity drops, and repairs charge the ledger. The gaps are disclosure
(the agent sees a lower slot count without the cause) and the fact that a
breakdown itself posts no cost until the repair is paid.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Condition, hours, outOfService, slots readable. |
| 2 | Acquisition | [02-acquisition.md](02-acquisition.md) | Delivery and serviceability gate the slot. |
| 3 | Wear | [03-wear.md](03-wear.md) | `applyMachineWear` runs in the Night pass. |
| 4 | Breakdown and grounding | [04-breakdown-and-grounding.md](04-breakdown-and-grounding.md) | `outOfService` removes the slot; orders pause. |
| 5 | Lay-up | [05-lay-up.md](05-lay-up.md) | Notice and cost in standard runs. |
| 6 | Repair and delay | [06-repair-and-delay.md](06-repair-and-delay.md) | Quote charged; downtime holds the slot. |
| 7 | Finance | [07-finance.md](07-finance.md) | Repair and wear post real entries. |
| 8 | Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | One maintenance probe exists; no wear-capacity artifact. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed
doc/artifact; **runtime-probed** = none (no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
