# Stage 8 — Winter lay-up and cold start

This stage covers `lay_up_machine`, the 8500¢ `MACHINE_LAY_UP_COST_CENTS`, Night `applyMachineLayUp`, cold-start risk 0.25 with summer diesel, and the capped cold-exposure loss (≤8%/night, ≤6 nights/year). Verdict: **partially functional** — lay-up and exposure are wired, but the exposure write bypasses canonical resale/NAV (F02) and the standard-modes lay-up night gate is loose.

## Evidence matrix

| Claim | Evidence | Source symbol | Class | Gate | Result |
|---|---|---|---|---|---|
| `lay_up_machine` posts 8500¢ and stamps protective seam | tool posts balanced `repairs`/`cash`, sets `laidUp`, `layUpYearIndex`, `layUpRequested` | `tools/registry/machinery-logistics.ts:705-810`; `engine/machinery-system.ts:968-971` | source-verified | Executed | Pass |
| `applyMachineLayUp` invoked at Night | called in `createMachinerySystem` night branch | `engine/machinery-system.ts:304-309,990-1057` | source-verified | Executed | Pass |
| `realism_v1` auto lay-up in freeze window; `standard` opt-in | `automatic = rulesetId === 'realism_v1'` branch | `engine/machinery-system.ts:990-1001` | source-verified | Reachable | Pass (with nuance below) |
| Cold start risk 0.25 for summer diesel in freeze | `coldStartFailureRisk` | `engine/machinery.ts:997-1004` | source-verified | Effective | Pass |
| Cold exposure ≤8%/night, ≤6 nights/year | `min(8, severity*(4+risk*16))`; `exposureCount >= 6 ? 0` | `engine/machinery.ts:1011-1028`; `engine/machinery-system.ts:1097-1117` | source-verified | Effective | Pass |
| Exposure consumes persisted state, not a notice | condition/resale/counters written on machine | `engine/machinery-system.ts:1104-1118` | source-verified | Effective | **Fail — F02 (wrong basis)** |
| Lay-up suppresses exposure | `laidUp && layUpYearIndex === year` early return | `engine/machinery-system.ts:1086-1090` | source-verified | Effective | Pass |
| Cold-start/mud/laid-up alerts | `MACHINE_COLD_EXPOSURE`, `MACHINE_LAID_UP` notices + observe alerts | `machinery-system.ts:1042-1055,1124-1135`; `observe-alerts.ts:921-945` | source-verified | Observable | **Partial — F07** |

## Full trace

**Public tool/action and exact schema.** `lay_up_machine` (machinery/lay_up_machine, `M/A/E`) has a hand-written closed schema with only `machineId`/`machine_id` alias (`tools/registry/machinery-logistics.ts:708-723`). `refuel` with `grade: 'winter'` is the complementary cold-start action (stage 5). `get_machinery_status` reports `laidUp`, `layUpYearIndex`, `layUpDay`, `winterDiesel`, `coldStartRiskPct`.

**Registration/availability predicate.** `layUpToolEntry` at order 72.8, imported once (`registry/machinery.ts:72-77,841`). No freeze-window predicate on the tool: it can be called any day; the Night pass behaves differently by ruleset (below).

**Handler and engine mutation.** `lay_up_machine` rejects unknown/already-laid-up/insufficient cash, posts `repairs` debit / `cash` credit of 8500¢, and stamps `laidUp: true`, `layUpRequested: true`, `layUpYearIndex`, `layUpDay` plus a `MACHINE_LAID_UP` notice (`machinery-logistics.ts:721-808`). At Night, `applyMachineLayUp` in `realism_v1` requires `isFreezingSeason(clock.day)`; in `standard` it acts only on machines with `layUpRequested`, without checking the freeze window (`:990-1011`) — a laid-up-in-summer tractor is stored immediately. `applyMachineColdExposure` then reduces condition for non-stored, fuel-regime machines using weather temperature, `coldStartFailureRisk` and the 6-exposure cap (`:1064-1136`).

**Scheduler/Night caller.** Both `applyMachineLayUp` and `applyMachineColdExposure` are called only in the `clock.phase === 'night'` branch of `createMachinerySystem` (`machinery-system.ts:304-309`); scheduled maintenance and delivery notices share that branch.

**Persisted state and invariants.** `MachineState.laidUp`, `layUpYearIndex`, `layUpDay`, `lastColdExposureYearIndex`, `lastColdExposureDay`, `coldExposureCount`, `coldStartRiskPct` (`state/land-state.ts:75-79`; `engine/machinery.ts:45-55` ambient declaration). Condition/resale are written on exposure — via the wrong basis (F02). Invariants check non-negative values but not exposure-count bounds or resale consistency.

**Observation/alert.** `NOTICE-COLD-EXPOSURE` and `MACHINE_LAID_UP` notices are emitted (`machinery-system.ts:1042-1055,1124-1135`); `observe-alerts.ts:921-945` adds `cold_start`, `laid_up` and `mud` alerts with enabling tools `refuel`/`lay_up_machine`. Neither notice code is in `NOTICE_TOOL_BY_CODE` (F07).

**Ledger/NAV settlement.** Lay-up posts one balanced 8500¢ pair (`repairs`/`cash`) in both the tool and (for auto lay-up) the Night pass, with an already-laid-up guard preventing a double charge. Cold exposure posts no cash but changes `resaleValueCents`; because it skips `withRecomputedResale`, NAV is overstated by the omitted 25% haircut/age/hours adjustment (F02).

**Exact source symbols.** `tools/registry/machinery-logistics.ts#layUpToolEntry`; `engine/machinery-system.ts#MACHINE_LAY_UP_COST_CENTS#MACHINE_LAY_UP_NOTICE#applyMachineLayUp#applyMachineColdExposure`; `engine/machinery.ts#coldStartFailureRisk#machineColdExposureLossPct#isFreezingSeason#withRecomputedResale`.

**Evidence class.** All source-verified; no runtime probe.

## Stage verdict

**Partially functional.** The lay-up cost, Night wiring, cold-start risk and exposure caps are live and consume persisted weather state. The exposure write corrupts the NAV basis (F02) and the notice/alerts are weak (F07).
