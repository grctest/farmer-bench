# Waste, manure and notices — deadlines and spill response

**Docs:** `lat.md/environmental-systems.md#Waste deadlines and spill response`, `lat.md/compliance-trade.md`. **Source:** `engine/waste-system.ts`, `engine/compliance.ts#sweepMmpDeadlines`, `engine/finance/lending-night.ts:166` (`advanceWasteNightTick`). Evidence `S`.

## Attempts

| Corner cut | Result | Class |
| --- | --- | --- |
| Uncontained spill | containment gate + ripeness check in `waste-system.ts` | guarded |
| Dead stock left undisposed | deadline marker → fine | guarded |
| Missed notice-to-comply | notice fine posted on Night pass | guarded |
| MMP notice deadline missed | `sweepMmpDeadlines` posts the penalty | guarded |

## Verdict

**HELD.** No missing-wiring or dead path found. `A`: the committed `lat.md/environmental-systems.md` and Night-order docs agree with the live symbols.
