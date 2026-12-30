# Stage 1 — Identity and hazard state

Frost, winterisation and burst-pipe outcomes are dated field/right state, not
catalog sources.

## What is present (source-verified)

| Item | Symbol | Source | Class |
|---|---|---|---|
| Deadline 280 | `WINTERISATION_DEADLINE_DAY` | `engine/water-rights.ts:1032` | source-verified |
| Winterisation status | `winterisationStatus` | `engine/water-rights.ts:1062` | source-verified |
| Persisted winterised stamp | `field.winterisedYearIndex`, `field.winterisedDay` | `engine/state/field-state.ts` | source-verified |
| Planting frost gate | `frostPlantingGate` | `engine/water-rights.ts:1322` | source-verified |
| Stand-failure risk | `failedStandRisk = severe ? 0.65 : 0.3` | `engine/water-rights.ts:1354` | source-verified |
| Hardiness table | `FROST_CROP_HARDINESS_C` (weather.ts) / `FROST_TENDER_CROPS` | `engine/weather.ts:56`, `engine/water-rights.ts:1297` | source-verified |
| Burst state | `burstActive`, `burstUntilDay` | `engine/water-rights.ts:1137` | source-verified |
| Burst outcome | `burstPipeOutcome` | `engine/water-rights.ts:1093` | source-verified |
| Repair cost / window | `BURST_PIPE_REPAIR_COST_CENTS = 65_000`, `BURST_REPAIR_WINDOW_DAYS = 21` | `engine/water-rights.ts:1041,1044` | source-verified |
| Status tool | `get_winterisation_status` | `tools/registry/infrastructure.ts:629` | source-verified |

### Trace

- **Exposed:** `get_winterisation_status`, domain `operations`, phase `*`. No
  `available` predicate. It filters fields by `hasIrrigationSystem` (right/well
  record or tracked `pivotUniformityPct`).
- **Reachable:** always available; the agent can see `deadlineDay`, per-field
  `winterised`, `overdue`, `dueDay`, `daysUntil`, `burstActive`,
  `burstUntilDay`, `winterisedDay` and `enablingTool` (`repair_burst_pipe` when
  bursty, `winterise_irrigation` when due).
- **Executed:** pure read, no state mutation.
- **Effective:** the persisted field stamp (`winterisedYearIndex`/`winterisedDay`)
  controls `burstPipeOutcome` during Night (via `winterisationStatus`), and
  `burstUntilDay` controls `applyBurstFromField` → `checkIrrigationFeasibility`
  and `applyIrrigateCompletion`.
- **Observable / recoverable:** the status tool discloses the flag, the deadline
  and the next tool. `fieldWaterBudgetView` (used by `get_field_status`) also
  embeds `winterisation: WinterisationStatus`. The 21-day repair window is not
  published numerically (FW05-05).
- **Settled / durable:** the stamp is a plain persisted field field; it is part
  of the field state and survives ticks and year boundaries. Night is the sole
  writer of `burstUntilDay`; `repair_burst_pipe` is the sole clearer.

## Evidence matrix

| Gate | Requirement | Evidence | Result |
|---|---|---|---|
| Exposed | exactly one registry entry, correct domain/phase | `tools/registry/infrastructure.ts` (order 59.97) | pass |
| Reachable | available in all phases; no hidden state | no `available` predicate, filters only on persisted right/pivot | pass |
| Executed | handler reads persisted state | `winterisationStatus`, `burstActive` | pass |
| Effective | outcome consumes persisted state | `agronomy.ts` Night, `checkIrrigationFeasibility` | pass |
| Observable | status discloses deadline, risk, burst flag | `get_winterisation_status`, `fieldWaterBudgetView` | pass (window number missing → FW05-05) |
| Recoverable | enabling tool named | `enablingTool` field | pass |
| Durable | survives tick/year | persisted field fields | pass |

## Verdict for this stage

**Functional, with one Low observability gap** (FW05-05: the 21-day window is not
a numeric output field). Evidence class: `source-verified` only.

