# Stage 9 — Winter lay-up and cold start

**Stage verdict:** **Partially functional**. The 8,500¢ lay-up charge, stored `laidUp` state, 8%/6-night cold-exposure caps and 0.25 summer-diesel cold-start penalty are source-verified and live on Night ticks. Cold-start retry via winter-grade refuel is a real transition; un-lay-up is not (PP4-07), and a laid-up planter can still be bound (PP4-07).

**Persona/evidence:** seed not selected (no probe authorized), ruleset `standard`, horizon 365 days. All facts below are **source-verified**; no runtime-probed claim.

## Evidence matrix

| Gate | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Exposed — `lay_up_machine` tool + `refuel` winter grade | `machinery-logistics.ts:705-809,182-335` (lay-up schema hand-written `:714-720`) | source-verified | PASS |
| Executed — 8,500¢ charge, `laidUp` stored, cannot be double laid same year | `machinery-logistics.ts:734-775`; `machinery-system.ts:990-1057`, cost `:968` | source-verified | PASS |
| Executed — un-lay-up transition exists | no `laidUp:false` writer in `src/` | source-verified | **FAIL — PP4-07** |
| Effective — cold exposure ≤8%/night, ≤6 nights/year, laid-up protected | `machinery.ts:1011-1031`; `machinery-system.ts:1064-1119` | source-verified | PASS |
| Effective — 0.25 summer-diesel freeze penalty on live tick | `machinery.ts:998-1009`; `machinery-system.ts:181-185,204-217,1097-1103` | source-verified | PASS |
| Reachable — cold-start retry via winter refuel | `machinery-logistics.ts:206-213,246-260,303` | source-verified | PASS |
| Reachable — laid-up machine cannot be hitched | `machine-capability.ts:74-105`; `registry-work-order-zones.ts:286-295` (no `laidUp` filter) | source-verified | **FAIL — PP4-07** |

## Full trace

- **Public tool / action + exact schema.** `lay_up_machine` action `lay_up_machine`, phase M/A/E (`machinery-logistics.ts:708-713`) has a hand-written closed schema `{ machineId }` (`:714-720`). `refuel` (`:182-198`) accepts `grade: 'summer'|'winter'`; `litres` missing from the generated schema (PP4-04).
- **Registration / availability predicate.** `layUpToolEntry` spread into `machineryToolEntries` (`tools/registry/machinery.ts:841`); no availability gate. Night `applyMachineLayUp` in `standard` acts only when `layUpRequested === true` (`machinery-system.ts:990-998`); in `realism_v1` it acts automatically in freezing season (`:991-993`).
- **Handler.** `lay_up_machine.invoke` rejects unknown machine and same-year double lay-up (`machinery-logistics.ts:724-743`), checks cash ≥8,500¢ (`:744-750`), posts `repairs`/`cash` (`:751-767`), stamps `laidUp`, `layUpRequested`, `layUpYearIndex`, `layUpDay` (`:768-775`), emits `MACHINE_LAY_UP_NOTICE` (`:785-798`) and returns `daysUntilFreeze` (`:805`). No action clears these stamps (PP4-07).
- **Engine mutation.** Night `applyMachineLayUp` charges 8,500¢ and stamps for machines requested but not yet laid this year (`machinery-system.ts:1000-1055`); `applyMachineColdExposure` resolves weather temperature, skips laid-up machines for the year, caps exposure at 6 nights and applies `machineColdExposureLossPct(temperature, risk)` (`machinery.ts:1011-1031`; `machinery-system.ts:1064-1119`). During work, `coldStartFailureRisk(machine.winterDiesel === true, freezing)` adds 0 for winter grade / 0.25 for summer grade in freeze to the breakdown probability (`machinery.ts:998-1009`; `machinery-system.ts:181-185,204-217`).
- **Scheduler / Night caller.** `createMachinerySystem.run` calls `applyMachineLayUp` and `applyMachineColdExposure` on Night ticks (`machinery-system.ts:304-309`); both are live in `standard` — lay-up requires the agent's request, cold exposure is automatic for machines in the fuel regime (`fuelTankL !== undefined`).
- **Persisted state + invariants.** `laidUp`, `layUpRequested`, `layUpYearIndex`, `layUpDay`, `lastColdExposureYearIndex/Day`, `coldExposureCount`, `coldStartRiskPct`, `winterDiesel` persisted; condition/resale recomputed via `fullConditionValueCents` (`machinery-system.ts:1107-1117`); invariants keep condition 0..100 and cash=ledger (`invariants.ts:699-700`).
- **Observation / alert.** `get_machinery_status` exposes `laidUp`, `layUpYearIndex/Day`, `freezing`, `coldStartRiskPct`, `winterDiesel`, `setupHint` (`tools/registry/machinery.ts:262-285`); cold-start alert names `refuel` and lay-up notice names `lay_up_machine` (`observe-alerts.ts:927-937`).
- **Ledger / NAV settlement.** Lay-up posts `repairs`/`cash` once (tool `:751-767`, Night `:1012-1028`, with duplicate-year guard `:1002-1004`); cold exposure reduces `resaleValueCents` through the condition write, counted once in NAV (`scoring.ts:461-462`). No refund path exists because there is no un-lay-up (PP4-07).

Linked findings: PP4-04, PP4-07.
