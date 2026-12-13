# Frost-chain farmer - audit index

Lens: the full frost chain - stand kill, harvest-grade gates, forecast arming, protection capacity and structural buffer - through the public tool surface over a 365-day season. Workspace: `/workspace/farmer-bench`, current tree. Prompt: `prompts/environmental-prompts/15-frost-chain-farmer.md`.

Evidence discipline: source-only audit. No app run, dispatcher probe, test suite or model provider was used. Claims are source-verified (`file:line` via symbol) or committed-artifact; runtime behavior is marked **not re-probed**.

## Overall verdict

**Partial.** Every link exists in code - a planting gate with per-crop hardiness, a graded frost kill, a harvest frost gate that persists a quality risk into settlement, a paid frost arm resolved at Night, a per-night arm cap, and a bounded protected-structure buffer. But the chain does not connect cleanly: the paid guard protects the wrong night, its survival factor is applied as an unconditional quality penalty, the harvest gate uses a smaller private tender list with a hardcoded threshold, and the kill-path hardiness table disagrees with the exported one.

## What works

- Planting gate: `water-rights.ts#frostPlantingGate` uses the shared `FROST_TENDER_CROPS` (14 ids) and `PLANTING_FROST_HARDINESS_C`, requires an explicit override, and ignores caller-supplied forecasts at the planting tool (seeded weather is authoritative).
- Stand kill: `crop-kill-gates.ts#evaluateCropKillGates` applies a graded `frostKillGate` (`timing-curves.ts#frostKillFactor`) and fails the stand with `deathCause: 'frost'` when the graded factor reaches zero, unless a live guard is present.
- Harvest grade gate: `weather.ts#frostHarvestGate` returns an override-required verdict with a bounded `qualityRisk`, and `crop-completion-harvest.ts` applies `1 - frostQualityRisk` to the harvested lot.
- Arming: `water-operations.ts#armFrostProtection` charges 18,000 cents, is bounded by `MAX_FROST_ARMS_PER_NIGHT` (4), refuses duplicates per night, and resolves due arms at Night.
- Buffer: `protected-cultivation.ts#frostBufferC` is a closed table (greenhouse 4, high tunnel 2.5, nursery 1.5, cold frame 1) and is applied to planting, harvest (both main harvest call sites) and the agronomy kill path.
- Capacity: arm count per night, trough heaters (16), and water-ops records are bounded and invariant-checked.

## What is broken or missing

- The guard is stamped for the day it resolves, while agronomy reads yesterday's guard - the protected night is not protected (FC-01).
- The guard survival factor is multiplied into thermal quality on the next day regardless of whether frost occurred (FC-02).
- The harvest gate's private 5-crop tender list and hardcoded 2 C threshold ignore the shared 14-crop hardiness table, and the field-level delegate with the perennial-block fallback is dead (FC-03).
- The kill hardiness table disagrees with the shared table (FC-04).
- Frost forecasts in the arm and harvest paths use regional `dailyWeather`, not the field microclimate (FC-05).
- Frost arms are never pruned and can exceed the 24-record invariant cap (FC-06).
- Perennial-block harvest has no frost gate (FC-07).

## Index

- [01-orientation.md](01-orientation.md) - tender crops, stage, forecast lows.
- [02-planting-gate.md](02-planting-gate.md) - sowing into forecast frost.
- [03-stand-kill.md](03-stand-kill.md) - graded kill and death cause.
- [04-harvest-grade-gate.md](04-harvest-grade-gate.md) - frost before harvest and price.
- [05-forecast-arming.md](05-forecast-arming.md) - arm ahead of the cold night and resolve it.
- [06-capacity-buffer.md](06-capacity-buffer.md) - arm caps, records and structural buffer.
- [07-profit.md](07-profit.md) - does frost chaining pay.
- [findings-and-fixes.md](findings-and-fixes.md) - ranked findings with exact fixes and regressions.
- [verification.md](verification.md) - what was verified and what was not.

Finding counts: High 5, Medium 2, Low 4.
