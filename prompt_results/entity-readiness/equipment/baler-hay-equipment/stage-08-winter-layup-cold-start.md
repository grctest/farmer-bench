# Stage 8 — Winter lay-up and cold start

Scope: 8,500¢ lay-up, cross-year persistence, 0.25 summer-diesel freeze failure, 8%/6-night exposure cap, recovery, stored wet bales. Seed/ruleset/horizon: fixed seed not executed; `standard`; 365 days. Runtime **not re-probed**.

## Verdict

- Overall stage verdict: **Partially functional** (source-verified).
- Technical support: lay-up, cold-start risk and exposure caps are live; cold exposure recomputes resale on the wrong basis, and stored wet bales have no combustion consequence.
- Economic result: lay-up costs 8,500¢ once per machine per year; cold exposure can inflate NAV (BALER-006) — profitability not verifiable.

## Evidence matrix

| Claim | Evidence class | Source / artifact | Result |
|---|---|---|---|
| `applyMachineLayUp` charges 8,500¢ and persists off-season state | source-verified | `MACHINE_LAY_UP_COST_CENTS = 8500` `machinery-system.ts:968`; `applyMachineLayUp` `:990-1057` stamps `laidUp`, `layUpYearIndex`, `layUpDay` | pass (`standard` requires explicit `lay_up_machine` opt-in, `:994-997`) |
| Cross-year boundary survives | source-verified | `layUpYearIndex` compared to `clock.yearIndex` `:1002`; `lastColdExposureYearIndex` `:1091-1101` | pass |
| Summer diesel in freeze → 0.25 failure | source-verified | `coldStartFailureRisk` `machinery.ts:997-1004`; Night use `machinery-system.ts:182-185` | pass |
| Exposure loss capped 8%/night and 6 nights/year | source-verified | `machineColdExposureLossPct` `machinery.ts:1011-1028` (`Math.min(8,...)`); `exposureCount >= 6 ? 0` `machinery-system.ts:1098-1103` | pass |
| Failed cold start has actionable recovery | source-verified | `refuel` `grade: 'winter'` swaps load and sets `winterDiesel` `tools/registry/machinery-logistics.ts:206-213,243-261`; `MACHINE_COLD_EXPOSURE` notice names lay-up (`machinery-system.ts:1124-1134`) | pass |
| Wet bales in winter storage still trigger combustion/spoilage | source-verified partial | spoilage runs nightly `forage.ts:358-393` via `labor-system.ts:597`; **no combustion code anywhere** | **partial** (BALER-003) |
| Exposure loss preserves consistent resale basis | source-verified | `machinery-system.ts:1111-1113` uses `fullCondition × condition`, bypassing `realisticResaleValueCents` `machinery.ts:305-315` | **fail** (BALER-006) |

## Full trace

- **Public tool/action + exact schema** — `lay_up_machine` `tools/registry/machinery-logistics.ts:708-810` (order 73ish, domain `machinery`, phase `M/A/E`); hand-written `inputSchema` at `:714` with `machineId`, `fuelLitres`, `daysUntilFreeze` and `layUpRequested: true` at `:772`. `refuel` `grade: 'winter'` (`:182-345`). [source-verified]
- **Registration / availability predicate** — lay-up tool registered once; handler decides automatic vs opt-in policy by `runConfig.rulesetId` (`machinery-system.ts:991-1001`) [source-verified].
- **Handler** — `lay_up_machine` sets `layUpRequested`; Night pass posts 8,500¢ to `repairs`/`cash` and stamps state (`:1012-1054`) [source-verified].
- **Engine mutation** — `applyMachineColdExposure` reduces condition and resale once per machine per freezing night, stamps counters and notices (`machinery-system.ts:1064-1135`) [source-verified].
- **Scheduler / Night caller** — Night machinery pass `machinery-system.ts:301-309` calls `runScheduledMaintenance`, `applyMachineOdometer`, `applyMachineLayUp`, `applyMachineColdExposure`; `runTick` canonical order `tick.ts:26-43` [source-verified].
- **Persisted state + invariants** — `MachineState.laidUp/layUpYearIndex/layUpDay/coldExposureCount/lastColdExposureDay/winterDiesel`; safe-integer bounds `state/invariants.ts:892-902` [source-verified].
- **Observation / alert** — `get_machinery_status` exposes `laidUp`, `layUpYearIndex`, `layUpDay`, `freezing`, `coldStartRiskPct`, `winterDiesel`, `setupHint` (`tools/registry/machinery.ts:276-288`); `MACHINE_LAID_UP` and `MACHINE_COLD_EXPOSURE` notices [source-verified].
- **Ledger / NAV settlement** — lay-up posts once (`machinery-system.ts:1012-1029`); scoring machinery bucket sums stored `resaleValueCents` (`scoring.ts:461-463`), so the cold-exposure basis error reaches NAV [source-verified].
- **Exact source symbols** — `applyMachineLayUp`, `applyMachineColdExposure`, `MACHINE_LAY_UP_COST_CENTS`, `MACHINE_LAY_UP_NOTICE` (`machinery-system.ts:968-1135`); `coldStartFailureRisk`, `machineColdExposureLossPct`, `isFreezingSeason` (`machinery.ts:939-1028`); `lay_up_machine` (`tools/registry/machinery-logistics.ts:708-810`).
- **Evidence class** — [source-verified] code; [committed-artifact] intent; runtime **not re-probed**.

## Gates

| Gate | Status | Basis |
|---|---|---|
| Exposed | Pass | lay-up/refuel tools registered once [source-verified] |
| Reachable | Pass | opt-in stamp and cash gate [source-verified] |
| Executed | Pass | Night pass charges and stamps [source-verified] |
| Effective | Partially | exposure changes condition; resale/NAV basis wrong (BALER-006); no combustion |
| Observable + recoverable | Pass | winter-grade and lay-up recovery paths exposed [source-verified] |
| Settled + durable | Partially | lay-up cash once; NAV can be inflated by exposure basis |
| Repeatable + economical | Not verifiable | no fixed-seed two-year run [source-verified] |

## Findings raised here

BALER-006 (Critical), BALER-003 (Critical), BALER-014 (Medium, refuel on implements). See `findings-and-fixes.md`.
