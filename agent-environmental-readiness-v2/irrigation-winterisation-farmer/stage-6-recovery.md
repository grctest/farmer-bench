# Stage 6 — Recovery

**Question:** does the system work again after repair, or stay broken for the season?

## What works

- The engine defines a complete physical contract: `applyBurstToField` stamps `burstUntilDay` (`water-rights.ts:646-655`), `burstActive` checks it against the clock (`:658-666`), `clearBurstFromField` removes it (`:669-675`), and `pipeBurstIrrigationGate` refuses irrigation with `PIPE_BURST_ACTIVE` and `enablingTool: 'repair_burst_pipe'` while active (`:694-708`). `checkIrrigationFeasibility` consults the gate (`:918-928`).
- The `repair_burst_pipe` tool is registered (`src/farmbench/tools/registry/infrastructure.ts:361-409`): it checks `burstActive || stamped`, derives the cost from `burstPipeOutcome`, posts `repairs`/`cash`, and clears the stamp with `clearBurstFromField` (`:2,664`-area). `get_winterisation_status` exposes `burstActive`/`burstUntilDay` with the enabling tool (`:335-356`).

## What is broken / missing for an agent

- **The whole recovery loop is dead code in the live season.** `applyBurstToField` has no caller, so `burstUntilDay` is never written outside the tool; a burst therefore produces only a notice and a fee. `burstActive` is always false at the start, so `repair_burst_pipe` returns `NO_IRRIGATION_NEEDED` (`registry/infrastructure.ts:378-382`). This contradicts the CHANGELOG claim that "burst pipes physically gate irrigation until `repair_burst_pipe`" (F-50-01, Critical).
- `get_winterisation_status` will therefore always report `burstActive: false`, even immediately after a burst notice — the agent sees a contradiction between the notice and the status.

## How to fix

Call `applyBurstToField` from `settleFieldWeatherAndSoil` when `burst.failed`, carrying the stamped field into the `updated` field object in `agronomy.ts:806-814`; then `checkIrrigationFeasibility` will physically gate irrigation, `get_winterisation_status` will report the break, and `repair_burst_pipe` will be reachable. Add a seeded assertion that an un-winterised irrigated field refuses `irrigate_field` after the freeze and accepts it again only after `repair_burst_pipe`.

**Docs:** `lat.md/land-water.md#Irrigation hazards and frost`, `lat.md/state-model.md#Core and extensions`, `lat.md/tool-domains.md#Result codes`.
