# Cold-start machinery farmer - audit index

Lens: cold-weather machinery failure - keeping summer-fuelled diesel equipment usable through freezing months, over a 365-day season.

Prompt: `prompts/environmental-prompts/45-cold-start-machinery-farmer.md`
Target: `prompt_results/agent-environmental-readiness-v2/cold-start-machinery-farmer/`

## Overall verdict

**Live but not calibrated, and not measured as a season.** Freezing is detected from weather with a calendar fallback; summer diesel in freezing conditions carries a 25% cold-start upset that is added into the Night breakdown roll; cold work applies a 4x factor against a 0.5 baseline wear factor; overnight cold-soak removes condition; winter-grade refuel and lay-up are real state mutations; and the capability gate refuses cold work with summer diesel. What is weak: the cold-start probability has no temperature gradient, the applied cold wear is 8x the non-winter baseline rather than the named 4x, the capability gate and the Night pass use different temperature authorities, and the "profit" evidence is a static projection rather than a fixed-seed 365-day run.

## Severity counts

Critical 0 - High 1 - Medium 5 - Low 3 (9 findings, see [findings-and-fixes.md](findings-and-fixes.md)).

## Evidence classes

- **source-verified**: read directly in `src/` or a committed artifact; exact file/symbol cited.
- **not re-probed**: no app run, dispatcher probe, test suite or model provider was used. A fixed-seed runtime probe would use seed 1, the current single ruleset, the standard opening and 365 days.

## Index

- [01-orientation.md](01-orientation.md) - stage 1: condition, fuel and freezing state visible?
- [02-freezing-detection.md](02-freezing-detection.md) - stage 2: is the cold season detected and signalled?
- [03-cold-start-risk.md](03-cold-start-risk.md) - stage 3: does summer diesel create real start risk?
- [04-breakdown-hazard.md](04-breakdown-hazard.md) - stage 4: does the risk become breakdowns?
- [05-wear.md](05-wear.md) - stage 5: is cold wear genuinely multiplied?
- [06-mitigation.md](06-mitigation.md) - stage 6: can the agent warm, refuel or avoid cold starts?
- [07-profit.md](07-profit.md) - stage 7: is a fixed-seed year measured?
- [findings-and-fixes.md](findings-and-fixes.md) - severity-ranked findings and exact fixes.
- [verification.md](verification.md) - method, what passed, what was not re-probed.

## Resolved since the matching audit (re-verified in source)

- `COLD_START_UPSET_PCT` is an exported 0.25 constant (`src/farmbench/engine/machinery.ts:1654`).
- `COLD_WEAR_MULTIPLIER` is a named 4 (`src/farmbench/engine/machinery.ts:206`) and is the value the wear switch applies (`src/farmbench/engine/machinery-system.ts:454-456`).
- Cold-soak on unstored machines is a real Night condition write with resale recomputation (`src/farmbench/engine/machinery-system.ts:2606-2690`).
- Winter-grade refuel clears the cold-start stamp and is sourced from the drawn lot, not the caller label (`src/farmbench/tools/registry/machinery-logistics.ts:930-1030`).

## Still open

- [CS-01] The only cold-start "profit" evidence is a static transform plus projection; no 365-day cold-start run exists.
- [CS-02] Cold-start failure risk is a flat 25% at any freezing temperature.
- [CS-03] Applied cold wear is 4 vs 0.5 = 8x the non-winter baseline, not the named 4x.
