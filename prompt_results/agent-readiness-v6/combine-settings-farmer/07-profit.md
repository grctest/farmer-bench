# 07. Profit

**Evidence class:** source-verified (no runtime probe).
**Probe parameters (not executed):** seed = run seed, `rulesetId` = `realism_v1`, opening scenario = default starting farm, horizon = 365 days / 1,460 ticks.

## Stage verdict

**Technical support: partially functional. Economic result: not verifiable (source-only).** The recorded year does punish wrong headers, rocks, bad timing, and downtime through real yields and costs, but it does not reward machine tuning: the unconfigured, calibrated combine is already loss-optimal, so there is no setting-derived upside to the persona.

## Evidence matrix

| Question | Finding | Source | Class |
|---|---|---|---|
| Does the year reward tuned machines? | No positive setting reward: `combineLossFromSettings` is 0 for every in-window value, identical to omitting settings; no bonus term exists | `src/farmbench/engine/harvest.ts:361-415` | source-verified |
| Does speed trade quality for time? | No — `groundSpeedKph` feeds only the loss function; order duration uses header/implement catalog speed (or `speedKmh` arg), so the agent cannot trade speed for field hours | `src/farmbench/engine/crop-operations.ts:387-443`; `src/farmbench/tools/registry-work-orders.ts:650-705` | source-verified |
| Does the year punish wrong headers? | Yes — refused by default; with `mismatchOverride`, 18% field loss + 5% dockage reach lot quantity/value and the sample/high-moisture grade ladder | `src/farmbench/tools/registry-work-order-harvest.ts:274-330`; `src/farmbench/engine/harvest.ts:850-880` | source-verified |
| Does the year punish rocks? | Yes — every `stoneLoad > 0` harvest posts 25,000¢ and 2 days downtime unless the agent first uses `stone_pick` to reduce the load; stone-sensitive crops also take a seeded extra bill and condition loss | `src/farmbench/engine/crop-completion-harvest.ts:570-665`; `src/farmbench/engine/harvest.ts:542`, `:560`; `src/farmbench/engine/crop-operations.ts:2092-2122` | source-verified |
| Does the year punish bad timing? | Yes — moisture/delay loss, calibrated shatter, frost quality risk, trafficability pauses and work-window refusals | `src/farmbench/engine/crop-completion-harvest.ts:880-905`; `src/farmbench/tools/harvest-gates.ts`; `src/farmbench/engine/work-windows.ts:189` | source-verified |
| Does the year punish downtime? | Yes — breakdown/repair/rock downtime sets `outOfService`/`readyTick`; incapable or down machines cannot bind, so the work queues/pauses and accrues delay loss and missed windows | `src/farmbench/engine/machinery.ts:767`; `src/farmbench/engine/crop-completion-harvest.ts:1147-1155`; `src/farmbench/engine/scheduler/index.ts` | source-verified |
| Does the year reward the persona's edge? | Weakly: the only “tuning” that pays is avoiding the 2% uncalibrated base loss and staying in the hidden safe window; `calibrate_equipment` costs worker hours, `stone_pick` costs passes — avoidance, not optimisation | `src/farmbench/engine/crop-completion-harvest.ts:1090`; `src/farmbench/engine/calibration.ts:293` | source-verified |
| Second cycle works? | Yes structurally: repeated harvests mint distinct lots (`L-<order.id>`, zone-year ids); `workOrderIdSequence` is a persisted high-water; calibration interval is 365 days so the next year requires a fresh stamp; harvest summary retention is four crop years | `src/farmbench/engine/scheduler/work-orders.ts`; `src/farmbench/engine/calibration.ts:76`; `src/farmbench/engine/harvest-summary.ts` | source-verified |
| Terminal ledger / inventory / NAV | `scoreFarmRun` composes `computeNav` (inventory at lot `valueCents`, machinery at condition-scaled resale, forced-liquidation haircuts); `assertStateInvariants` runs each tick and validates inventory/lots, work-order ids, harvest summaries and ledger attempts | `src/farmbench/engine/scoring.ts:1141`, `:1408`; `src/farmbench/engine/state/invariants.ts:256` | source-verified |
| A 365-day terminal state? | The clock/horizon machinery exists (`resolveRunConfig`, 4 phases/day), but no fixed-seed 365-day run was executed here; no profit, harness-fault, or terminal-invariant claim is made | `src/farmbench/engine/run-config.ts:205` | source-verified (structure only) |
| Reference-profitability caveat | No seed-1 or reference-farm result was used; generic reference profitability cannot establish this persona's economics | — | — |

## Persona economics (source arithmetic, not a run)

- **Worst case (no action):** uncalibrated combine → 2% yield loss on every harvest; every `stoneLoad > 0` field → 25,000¢ + 2 days; a wrong header → 18% + 5% dockage; late/wet harvest → up to 0.3%/day plus moisture and shatter loss.
- **Best available actions:** calibrate once per year (2% recovered, worker-hours cost), pick stones on stony fields (passes + machine hours), use the correct header (claimable from `get_machinery_status.equipmentCatalog.cropScope`), harvest inside window.
- **No upside from settings:** because the default is 0 and every in-window value is also 0, a loss-minimal policy is to pass no settings at all. A tuning persona cannot beat an untuned, calibrated combine on this mechanic.
- **Costs are real:** fuel/wear per tick, calibration/stone-pick labour hours, repair parts/labour/downtime, and harvest cost terms folded into `harvestSummary.costCents`.

## Status

- Technical support: partially functional (C32-F1, C32-F2, C32-R2)
- Economic result: **not verifiable** — a fixed-seed 365-day dispatcher run is required; source shows no positive payoff to tuning and a reachable but costly rock-avoidance path.
- Repeatable: structurally yes; terminal invariants are enforced each tick; not runtime-probed.
