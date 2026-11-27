# Stage 6 — Cost and NAV

Question: is lay-up cost settled and balanced against damage avoided?

## Design intent

`lat.md/machinery-labor.md` says all postings land in the ledger; `lat.md/enterprise-economics.md` says NAV prices resale from a stable full-condition basis.

## What works (source-verified)

- Cost is a balanced posting: `repairs` debit / `cash` credit of `MACHINE_LAY_UP_COST_CENTS = 8,500` (`tools/registry/machinery-logistics.ts:1228-1244`; `machinery-system.ts:1570-1587`). The handling is identical in the tool and Night paths.
- Value protected: `withRecomputedResale` (`machinery.ts`, used at `machinery-system.ts:1698`) recomputes resale from the stable full-condition basis, so avoided condition loss is an avoided NAV write-down; scoring prices machines/resale through the NAV authority (`scoring.ts`, `lat.md/machinery-labor.md#Machinery wear`).
- The notice text reports the 8,500-cent cost (`machinery-logistics.ts:1286`; `machinery-system.ts:1622-1624`), so the agent can reconcile cash and the notice.

## What is broken / missing for an AI agent

- No tool result reports `damageAvoidedCents` or a break-even comparison against the 8,500-cent cost; the agent must infer that avoiding even a few 8%-of-basis nights pays for storage.
- If a machine is laid up and then sold, `resaleValueCents` reflects current condition while `fullConditionValueCents` basis is stamped; `structureResaleValueAtCondition` (`machinery.ts:420`) handles structures, but there is no published machine-side "lay-up paid off" readout.

## How to fix

- Return `avoidedColdExposureCents` estimate (basis × expected loss over remaining freezing nights) from `lay_up_machine` and add a `layUpBreakEvenNights` field to the action data.
