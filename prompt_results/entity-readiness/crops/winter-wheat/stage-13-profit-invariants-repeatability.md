# Stage 13: Profit, invariants and repeatability — winter wheat

**Stage verdict: Not functional.** A 365-day run cannot reach the year-2 harvest, so the autumn-cost/summer-revenue reconciliation is unattainable by default.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Horizon impossibility | `src/farmbench/catalog/data/crops/winter_wheat.json:57 / catalog/crops.ts#cropCalendarWindow:250-262 / observability.ts:1704-1705` | source-verified | harvest endDay > 365; `requiresMultiYear:true`, `enablingTool:'season --days 730'` |
| Clock rollover | `src/farmbench/engine/clock.ts:122-130` | source-verified | 365-day run ends yearIndex 1/day 1 with a mature stand and no sale |
| Ledger split | `src/farmbench/engine/ledger.ts#postLedgerEntry / scoring.ts#scoreFarmRun` | source-verified | autumn costs post in year 1; summer revenue would post in year 2, outside the default horizon |

## Complete end-to-end trace

- Invariants: crop/soil/storage assertions in `src/farmbench/engine/state/invariants*.ts` run through `assertStateInvariants` at `src/farmbench/engine/state/invariants.ts`; `runTick` calls it after every tick (`tick.ts:102-104`).
- A 730-day run is required; no such fixed-seed probe was authorized. The impossibility is source-derived, not runtime-probed.

## Findings at this stage

WW-01 (Critical) is decisive; WW-02 (High) and WW-03 (Medium) are residual.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
