# The dead-stock and disposal farmer

## Verdict
Playable with manual fallback: Manual can dispose through `husbandry_task` and `manage_predation`, read waste status and collect waste, but Guided has no disposal chore and no deadstock deadline queue.

## Player loop
1. Read deaths, undisposed stock, severity, deadline clocks and enabling tools.
2. Choose a method (renderer, compost with fresh bedding, or bury where registered) by cost and pathogen risk.
3. Dispose before the 24–72 hour deadline to avoid late fines and compounding charges.
4. Keep inspectors satisfied, respond to notices, and protect neighbour standing.
5. Compare prompt, late, compost, renderer, buried and neglected disposal through charges, disease, standing, cash and NAV.

## Required actions
- Orientation: `get_herd_status`, `get_waste_status`, `manage_predation action=status`, `get_observation`.
- Disposal: `husbandry_task task=dispose` (`renderer|compost`), `manage_predation action=dispose` (`render|compost|bury`).
- Waste and inspection: `collect_waste`, waste-duty sampling, notice/fine response.
- Settlement: `sell_product`, `end_phase`/`advance_one_day`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| Herd / waste status | Partial (herd only) | Yes (read-only) | Job only | No deadstock queue or deadline clock |
| Dispose via husbandry | Missing | Yes (`herdId`, task/method) | Job only | No Guided action |
| Dispose via predation | Missing | Yes for dispose; install control blocked | Job only | No method comparison |
| Collect waste | Missing | Yes | Job only | No waste card in Guided |
| Inspection / notices | Missing | Partial | Job only | No notice workflow |
| Time advance | Yes | Yes | n/a | No deadline prompt |

## Critical gaps
1. **No deadstock surface.** Deaths, severity, hours remaining and expected fines are not shown as a queue; `get_waste_status` output only lands in the Inbox.
2. **Guided lacks disposal.** `action-catalog.ts:41` has no `husbandry_task` or `manage_predation` entry.
3. **No method trade-off view.** Renderer, compost and bury costs, pathogen risk and bedding requirements are not compared before choosing.
4. **Compounding is invisible.** The ruleset gate that turns on compounding is not disclosed in the UI.
5. **No seed control.** Disposal outcomes cannot be compared on a fixed seed from the session form.

## Recommended UX
1. Add a **Deadstock** card: each death with species/head, hours left, severity, method options, expected fine if late, and a one-click dispose.
2. Add Guided chores **Dispose deadstock** (method picker with bedding check) and **Collect waste**.
3. Show a method comparison: cost, pathogen-risk multiplier, and whether the method clears the shared duty clock.
4. Publish the compounding ruleset state and a "days late" projection in the card.
5. Add inspection notices with an enabling action.
6. Add seed input to the session forms.

## Priority
P1: deadstock queue and Guided dispose. P2: method comparison and compounding disclosure. P3: inspection workflow and seed input.

## Acceptance script
1. Start a farm with a mortality event; confirm no disposal chore exists (current) or open Dispose deadstock after the fix.
2. The Deadstock card shows the death, hours left and method options.
3. Choose compost without bedding; the UI blocks or warns.
4. Add bedding, dispose, and confirm the clock clears and the cash entry posts.
5. Leave a second death past the deadline; the projected fine and compounding appear.
6. Open `/play` and confirm both disposal vocabularies are reachable.
7. Repeat on a fixed seed in standard and realism_v1 and compare charges.

## Core dependencies (out of scope)
- DS-03: compounding is gated to `realism_v1`/a hidden seam and the active gate is not disclosed.
- DS-04: the inspection preview exists only in the Night automation pass.
- `husbandry_task`, `manage_predation`, `get_waste_status` and `collect_waste` exist in core; no new core tool is needed.
