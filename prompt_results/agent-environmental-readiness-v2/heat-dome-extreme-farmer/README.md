# Heat-dome-extreme farmer - audit index

Lens: a catalogued multi-day heat dome (trigger bands, return intervals, impact bands) end to end through the public tool surface over a 365-day season. Workspace: `/workspace/farmer-bench`, current tree. Prompt: `prompts/environmental-prompts/13-heat-dome-extreme-farmer.md`.

Evidence discipline: source-only audit. No app run, dispatcher probe, test suite or model provider was used. Every "works"/"broken" claim below is source-verified (`file:line` via symbol) or read from a committed artifact; runtime behavior is marked **not re-probed**.

## Overall verdict

**Partial.** The dome is catalogued, observable, publicly armable, and its flowering impact reaches the daily quality product. But the dome has no physical heat footprint (`tMaxUpliftC` is publish-only), its severity band never scales the applied loss, duplicate dome records stack, the livestock/apiary bands are dead, and there is no settled dome-versus-baseline profit evidence. The calibrated 1-in-6 figure is an *arming* rate, not the realized event rate.

## What works

- Catalog entry and return interval: `heat_dome` is in `events.json` at `annual_probability` 0.1667 and `CALIBRATED_EXTREMES` publishes a 1-in-6 return interval (`calibrated-weather.ts#extremeAnnualProbability` = 1/6).
- Public arming: `arm_disaster_campaign` with `eventId: heat_dome` stages a dome on a future day through `events.ts#armCatalogEvent` (no retainer for the single-event path).
- Observable before impact: `get_extreme_outlook` publishes enabled/armed/streak/trigger and, on request, the declared-vs-live trigger basis; `get_observation` publishes a `heatDome` block; `get_events` returns recorded events with stages.
- Streak-based trigger: the Night tick arms on `hotDayStreak >= HEAT_DOME_REQUIRED_HOT_DAYS` (5) at 32 C, using regime-aware weather.
- Flowering impact is real state: `impactBandMidpoint` multiplies the flowering heat factor inside `evaluateCropKillGates`, which flows into `thermalQuality` and the persisted daily-quality product (whole-field and zoned).
- Per-crop flowering heat-kill is decoupled from the dome constant (reads `FLOWERING_HEAT_RULES`/`floweringHeatMinimumHotDays`).

## What is broken or missing

- `tMaxUpliftC` is never consumed outside the outlook tool, so a dome does not raise temperature anywhere.
- The applied dome loss is the fixed midpoint 0.075 for every severity; `EVENT_MAGNITUDES.heat_dome` (0.7-1.3) and campaign `rawSeverity` never reach crop stress.
- No active-dome guard: consecutive qualifying nights create overlapping dome records that inflate hazard counts and compound factors.
- `livestockHeatMortality` and the catalog `affected_systems` livestock/apiary claims have no consumer.
- No forage disaster aid for `heat_dome` (generic `heat_wave` is eligible).
- The `heat_dome_response` driver only raises `shockFrequencyMultiplier`, which the heat-dome branch bypasses, so the driver does not raise dome probability.
- The compound-event notice id is phase-less, so two compound notices in one day collide with the notice-uniqueness invariant.

## Index

- [01-orientation.md](01-orientation.md) - what the agent can read about the dome before impact.
- [02-catalog-and-probability.md](02-catalog-and-probability.md) - catalog entry, return interval, arming draw.
- [03-trigger.md](03-trigger.md) - the streak gate, Night event creation, public arming.
- [04-impact-bands.md](04-impact-bands.md) - what magnitude/severity bands actually do to stress.
- [05-compounding.md](05-compounding.md) - overlap with other hazards and the compound factor.
- [06-settlement.md](06-settlement.md) - bushels, revenue, insurance and disaster assistance.
- [07-profit.md](07-profit.md) - whether planning around the dome pays.
- [findings-and-fixes.md](findings-and-fixes.md) - severity-ranked findings with exact fixes and regressions.
- [verification.md](verification.md) - what was verified, what was not, and how.

Finding counts: High 5, Medium 5, Low 5.
