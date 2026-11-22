# Stage 4 — Compounding

Question: do overlapping hazards amplify through a compound factor rather than summing or being ignored? **No.** The compounding helper is dead code; overlapping events are at best multiplied through independent quality factors, never amplified by `compoundEventFactor`.

## What works

- `compoundEventFactor(activeCount)` (`src/farmbench/engine/events.ts#compoundEventFactor:413-419`) is a well-formed pure function: returns 1 for 0–1 active hazards and `min(2, 1 + (activeCount - 1) * 0.25)` for more, with input validation. [[lat.md/events-markets#Events]]
- When hail and flood happen to be active together, `agronomy.ts:1002-1018` multiplies their quality factors (`(1 - 0.5*hailDamage) * 0.7`), so some co-occurrence effect exists — but this is ordinary multiplication, not the published compound factor, and the doc explicitly disclaims hidden causal effects in `events-breadth.ts:1-7`.
- Magnitudes are reachable and bounded: `eventMagnitude` (`events-breadth.ts:49-55`) reads `EVENT_MAGNITUDES` (`:15-45`) and is capped conceptually by `EVENT_MAGNITUDE_CEILING = 1.5` (`:58`); `get_events_summary` reports it (`registry/events.ts:75-88`). [[lat.md/events-markets#Event magnitude and breadth]]
- `eventLossCents` (`events-breadth.ts:109-121`) does reach a real settlement — `events.ts:147-162` posts a repair ledger debit for a `fire` event — showing the magnitude infrastructure can price consequences when a caller uses it.

## What is broken or missing for an AI agent

- **F-02 — `compoundEventFactor` has no callers.** Search across `src/` finds only its definition at `events.ts:413`. It is not imported by `createEventSystem`, `agronomy.ts`, `observe.ts`, or any tool. Multiple simultaneous events therefore never scale by 1.25/1.5/…; the persona's "overlapping events compound" premise is inert.
- **F-06 — kill gates are exclusive, not compounding.** `agronomy.ts:1045-1106` is an `if/else if` chain: a hail kill preempts the drown branch, so a stand hit by both hail and flood records one `deathCause` and one `failed` transition, not a stacked loss. [[lat.md/weather#Field weather]]
- **F-06a — campaign kinds lack magnitudes.** `EVENT_MAGNITUDES` (`events-breadth.ts:15-45`) has bands for `hail` (0.45–1.05), `flood` (0.65–1.25), and `price_spike` (0.45–1.15), but **no** band for the compound-campaign kinds `derecho`, `power_outage`, or `fuel_shortage`; those fall back to severity 1/0.6/0.3 (`:54`). A future campaign step of those kinds would report a coarse fallback magnitude.
- **F-03 — compounding is not observable.** No field in `buildObservation`, `get_events`, or `get_climate` reports an active count or compound multiplier, so an agent cannot even detect that two hazards overlap, let alone price the amplification.
- **F-09 — event-summary aliases are dead/duplicate** (`events.ts:321-325`), three unused names for one function.

## How to fix

1. In `createEventSystem` (after `triggered` is assembled, `events.ts:130-133`) compute the count of concurrently active events and call `compoundEventFactor(activeCount)`; persist the result (e.g. `compoundFactor`) on each active `EventState` and feed it into the quality/kill and loss calculations in `agronomy.ts:1002-1117` and `eventLossCents`.
2. Add dedicated `EVENT_MAGNITUDES` bands for `derecho`, `power_outage`, `fuel_shortage`, `wind`, and `replant_squeeze` so every campaign step has a reachable magnitude.
3. Replace the exclusive kill chain with a bounded accumulated damage score when multiple hazards are active (still one `deathCause` for audit, but a compounded severity), and publish `activeHazardCount` + `compoundFactor` in observation and `get_events_summary`.
4. Remove the unused summary aliases in `events.ts:321-325`.

## Evidence

Source-verified: `events.ts:147-162,321-325,412-419`; `events-breadth.ts:1-7,15-58,109-121`; `agronomy.ts:1002-1117`; `observe.ts`; `registry/events.ts:18-88`. Runtime seeded probe unavailable (environment EIO); see folder README.

Cross-links: [stage 3 — progression](stage-3-stage-progression.md) · [stage 5 — playbooks](stage-5-playbooks.md) · [findings](findings-and-fixes.md)
