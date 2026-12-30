# Gate 10 — Repeatable and economical

**Verdict: Partially functional (technical repeatability pass; economic result not verifiable without a runtime probe).**
Evidence class: `source-verified`. No runtime probe.

## Required proof

A second lactation/year reaches terminal state without harness faults; guard paths fail safely; support cost is separate from economic viability.

## Complete trace tuple

| Trace element | Value | Evidence class |
|---|---|---|
| Public tool / action and schema | Repeated `manage_livestock action=collect` / `manage_dairy` / `sell_product` / `buy_livestock` / `cull_livestock` / `breed` / `dry_off` over 365 and 730 days | source-verified |
| Registration / availability predicate | unchanged across years; `availableToolsForState` filters on live state only | source-verified |
| Handler | All handlers are pure `(state, input) => result` and use persisted clocks | source-verified |
| Engine mutation | `lactationDay` continues to increment for a cow not re-bred and is capped by `dairyDryOffDue`; a re-bred cow resets at calving; `yearIndex` rollover does not reset SCC/mastitis/hold/treatments | source-verified |
| Scheduler / Night caller | `advanceHerdForTick` runs every Night; `milkHoldUntilTick` decays with absolute ticks | source-verified |
| Persisted state | Same `HerdState` shape over multiple years; no year-length `% 365` bug in `taskIsDue` (absolute day; corrected) | source-verified |
| Observation / alert | `dueHealthTasks` and `dairy:<id>:dry_off` re-fire each year; `herdHealthAlerts` uses absolute day | source-verified |
| Recovery action | `buy_livestock` replacement (no free restock), `cull_livestock`, `dry_off`, `breed` | source-verified |
| Buyer / disposal gate | Same gates each year; hold/withdrawal absolute ticks persist into the new year | source-verified |
| Ledger / NAV settlement | Integer cents throughout; `scoreFarmRun` reads terminal NAV; `forcedLiquidationNav` is separate | source-verified |
| Exact source symbol | `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun`; `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`; `src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation`; `src/farmbench/engine/herd-health-programme.ts#taskIsDue` | source-verified |

## Gate verdict detail

- **Second lactation:** a cow that calves resets `lactationDay`, `scc`, `mastitis` and `missedMilkings`, so a second lactation is reachable within a 730-day horizon; a cow never re-bred dries off at 245 and stays dry (no terminal crash).
- **Harness safety:** no random exception in the live path; guard helpers (`nextTankTempC`, `tankDumpShare`, `milkSpoilageShare`) throw only on non-finite input, and inputs are derived from state, so no harness fault is exposed to an agent.
- **Trade-off accounting:** upkeep is real cost (cooler service 4500c, cool tank 900c, vet visit, CIP 600c/point, feed, labour, replacement 200000c/head) and is separate from the output value (component/SCC multiplier). The `dryOffEconomics` helper is advisory in `dry_off` but the save is not posted as a feed ledger reduction at dry-off; the tick feed path uses the herd's actual reserve.
- **Economics not verified:** no dispatcher run was executed, so no measured NAV/profit per seed. Source-derived direction: the 400 SCC collect dump understates income for 401–749 SCC milk; the double warm-tank haircut understates warm-load income; high-SCC breeds lose both yield and grade. This is a design-valid consequence set, but the net economic sign is unknown without a probe.

## Regressions for this gate

- **P-RP1 (positive):** over 730 days a herd can complete at least two lactations (calve → reset) with no thrown `HARNESS_ERROR`; the 305/245 cutoffs terminate milk cleanly and avoid negative product units.
- **N-RP1 (negative):** a never-milked herd does not credit free full yield: missed sessions at `3` cap the factor at `0.55` and the tank still follows `nextTankTempC`; a cow already dry refuses `dry_off` with `VALIDATION_ERROR` instead of crashing.
