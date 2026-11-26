# Stage 9 — Winter lay-up and cold start

**Gate result: Partially functional** (source-verified). Lay-up and cold exposure are live and priced, but there is no un-lay transition and the cold-start alert threshold is mis-scaled so it never fires.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| `lay_up_machine` charges 8500¢ and stamps stored state | `MACHINE_LAY_UP_COST_CENTS = 8500` (`engine/machinery-system.ts:968`); `layUpToolEntry.invoke` (`tools/registry/machinery-logistics.ts:705-810`) checks cash, posts `repairs` debit / `cash` credit (`751-767`), sets `laidUp`, `layUpRequested`, `layUpYearIndex`, `layUpDay` (`768-775`) and emits `MACHINE_LAID_UP`. Hand-written schema admits only `machineId` (`714-720`). | SV |
| Night lay-up on real ticks | `applyMachineLayUp` (`machinery-system.ts#applyMachineLayUp`, 990-1057) runs at Night (`305-309`); in `standard` it only lays up machines with `layUpRequested === true` (`994-1002`), charges once per year and refuses out-of-service/busy machines (`1005-1011`). | SV |
| Cold-exposure cap 8%/night and 6 nights/year | `machineColdExposureLossPct` returns `min(8, severity × (4 + risk × 16))` (`machinery.ts#machineColdExposureLossPct`, 1011-1028); `applyMachineColdExposure` (`machinery-system.ts#applyMachineColdExposure`, 1064-1136) skips laid-up machines (`1088-1090`) and stops after `exposureCount >= 6` (`1098-1103`), decrementing condition/resale and emitting `MACHINE_COLD_EXPOSURE`. | SV |
| Cold-start penalty 0.25 for summer diesel in freeze | `coldStartFailureRisk(winterDiesel, freezing)` returns 0 when not freezing, 0 with winter diesel, else **0.25** (`machinery.ts#coldStartFailureRisk`, 997-1004); consumed in `createMachinerySystem.run` (`machinery-system.ts:181-185, 215`) and `applyMachineColdExposure` (`1097`). Refuel with `grade: 'winter'` stamps `winterDiesel` (`machinery-logistics.ts:303, 390-392`). | SV |
| **No un-lay transition** | A source-wide scan finds `laidUp` only written at `machinery-system.ts:1036` and `machinery-logistics.ts:771`, and read at `machinery-system.ts:1002, 1088`, `observe-alerts.ts:931`, `observe-views.ts:1211`, `observe.ts:1438` and `get_machinery_status`. Nothing ever clears it; `observe-alerts.ts:934-936` even points the agent to `lay_up_machine` as the enabling tool for a machine already laid up. Cold-soak immunity therefore persists past winter and past the year boundary → **MW-25-03**. | SV |
| **Cold-start alert never fires** | `observe-alerts.ts:922` requires `(machine.coldStartRiskPct ?? 0) >= 25`, but the tick stores the fraction `0.25` (`machinery-system.ts:233, 251, 1114`). `get_machinery_status` likewise reports `0.25` under a `*Pct` field (`machinery.ts:279-281`) → **MW-25-05**. | SV |

## Full trace

| Hop | Implementation |
|---|---|
| Public tool / action / schema | `lay_up_machine` action `lay_up_machine`, phase `M/A/E`, closed schema `{ machineId }`; `refuel` with `grade: 'winter'` is the recovery path; `get_machinery_status` is the status read. |
| Registration / availability predicate | `layUpToolEntry` (order 72.8) → `machineryToolEntries` → `TOOL_REGISTRY`; rejects `ALREADY_LAID_UP` and `INSUFFICIENT_FUNDS`. |
| Handler | `layUpToolEntry.invoke` (`machinery-logistics.ts:721-808`); night `applyMachineLayUp` (`machinery-system.ts:990-1057`) handles automatic realism lay-up. |
| Engine mutation | `laidUp`, `layUpRequested`, `layUpYearIndex`, `layUpDay`; `condition`/`resaleValueCents` loss from `applyMachineColdExposure`; `coldStartRiskPct` stamp; `winterDiesel` from refuel. |
| Scheduler / Night caller | `createMachinerySystem.run` calls `applyMachineLayUp` and `applyMachineColdExposure` only on Night ticks (`machinery-system.ts:305-309`); work orders on out-of-service/grounded machines are paused by scheduler (`scheduler/index.ts:549-585`). |
| Persisted state / invariants | Fields survive ticks and snapshots; invariants check non-negative resale and unique ids but do not validate lay-up year/unlay transitions. |
| Observation / alert | `MACHINE_LAID_UP`, `MACHINE_COLD_EXPOSURE`, `FUEL_GELLING_RISK`; `get_machinery_status` reports laid-up and cold-start fields; the cold-start alert is dead (MW-25-05). |
| Ledger / NAV settlement | 8500¢ `repairs`/`cash` posting on lay-up; condition loss reduces resale and NAV; no ledger effect on cold exposure itself. |
| Source symbols | `machinery-logistics.ts#layUpToolEntry`; `machinery-system.ts#applyMachineLayUp`, `#applyMachineColdExposure`; `machinery.ts#machineColdExposureLossPct`, `#coldStartFailureRisk`; `observe-alerts.ts` cold-start/laid-up alerts. |

## Gate assessment

- **Exposed / Reachable** — pass.
- **Executed** — pass for lay-up and cold damage.
- **Effective** — partial: protection is permanent because `laidUp` is never cleared (MW-25-03).
- **Observable and recoverable** — partial: the cold-start alert threshold is wrong (MW-25-05) and the listed enabling tool cannot un-lay the machine.
- **Settled and durable** — passes mechanically, but the stuck flag distorts subsequent winters.
- **Repeatable and economical** — not established; no second-season runtime probe.

**Evidence class: source-verified.**
