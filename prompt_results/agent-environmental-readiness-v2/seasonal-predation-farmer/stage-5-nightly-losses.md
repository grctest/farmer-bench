# Stage 5 — Nightly losses

Are predation and disease mortality actually settled by the night tick as the calendar advances?

## What works

- **The predation draw runs every night and causes real loss.** `advancePredationNight` (`src/farmbench/engine/predation.ts`) is called from `src/farmbench/engine/labor-system.ts` on the Night pass. For each registered herd it rolls `bernoulli(risk.probability, ...)`, then decides injury vs kill, appends a `PRED-EVENT` record, and on a kill appends a `death` movement (`appendHerdMovement`) and decrements `head` (`src/farmbench/engine/predation.ts#advancePredationNight`).
- **Movement records keep disposal clocks honest.** The death movement feeds `deadStockDisposalGate`, which emits an idempotent `DEAD_STOCK_OVERDUE` notice with the `manage_predation` enabling tool.
- **Disease mortality is separate and live** through `advanceHerdDisease` on the same Night tick (`src/farmbench/engine/livestock-tick.ts`).
- **Hygiene/carcass state feeds disease introduction** (stage 3), so the two loss channels are coupled in one direction.

## What is broken or missing for an AI agent

- **Only one head is lost per predation event.** `const head = kill ? 1 : 0` regardless of herd size, so a 500-head flock and a 5-head flock lose the same one animal per event. (Medium.)
- **The event cap turns off further predation.** Once `current.events.length >= MAX_PREDATION_EVENTS` (24) the herd is skipped for the rest of the run's retained history, so a long season with an unattended herd eventually stops losing animals. (Medium.)
- **The predation pass is owned by the labor system.** It is invoked from `labor-system.ts`, not the livestock or a predation system in `CANONICAL_SYSTEM_ORDER`. If labor is ever disabled or reordered, the predation seam silently stops; this is an ownership/wiring fragility, not a current break. (Low.)
- **No injury-to-death progression.** An injury only subtracts 5 health points; there is no model of the injured animal later dying or needing treatment tied to the `manage_predation` record.

## Key references

- `lat.md/livestock.md`, `lat.md/finance-night.md`
- `src/farmbench/engine/predation.ts#advancePredationNight`, `#deadStockDisposalGate`
- `src/farmbench/engine/labor-system.ts` (`advancePredationNight` call)
- `src/farmbench/engine/livestock-tick.ts` (`advanceHerdDisease`)
