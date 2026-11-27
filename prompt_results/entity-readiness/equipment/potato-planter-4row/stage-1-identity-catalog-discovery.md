# Stage 1 — Identity, catalog and discovery

**Stage verdict:** **Partially functional**. The catalog identity and price triplet are source-verified and singular/clean (one entry, duplicate-ID guard, `plant` in `EQUIPMENT_OPERATIONS`, provider-visible machinery tools). The 28-day lead is not disclosed to the agent *before* ordering (PP4-09), and the machinery tool schemas hide the arguments needed to select used/financed/options (PP4-04).

**Persona/evidence:** seed not selected (no probe authorized), ruleset `standard`, horizon 365 days. All facts below are **source-verified**; no runtime-probed claim.

## Evidence matrix

| Gate | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Exposed (one entry, `plant`, scope `[potato]`, T2/150 hp/3 m/3 ac/h, prices 2,600,000 / 1,365,000 / 58,500, lead 28) | `catalog/data/equipment.json:719-744`; `catalog/equipment.ts:8-29,87-125` | source-verified | PASS |
| Exposed (duplicate ID + catalog validation) | `catalog/equipment.ts:164-197,200-221` | source-verified | PASS |
| Exposed (no grain-planter alias; single `potato_planter_4row` string in `src/`) | `grep potato_planter_4row` → only `equipment.json:719` | source-verified | PASS |
| Exposed (provider-visible tools; no placeholder/shadow registration) | `tools/registry/machinery.ts:180,309,683`; `tools/registry.ts:520-522,431-441` | source-verified | PASS |
| Exposed (schema admits used/financed/options) | `tools/input-schema-fallbacks.ts:404-413,415-563`; `tools/registry.ts:392-428,611-614` | source-verified | **FAIL — PP4-04** |
| Reachable (lead disclosed before order) | no catalog-read tool in `tools/`; lead only in tool return `machinery.ts:491-493` | source-verified | **FAIL — PP4-09** |
| Settled (price triplet consumed as price/residual/lease) | `machinery.ts:352-355,705-725`; `engine/equipment-acquisition.ts:71-76` | source-verified | PASS |
| Settled (late-order rejection) | `machinery.ts:315-505` (no order-time gate); `machine-capability.ts:93-104` | source-verified | **FAIL — PP4-09** |

## Full trace

- **Public tool / action + exact schema.** `buy_machine` action `buy`, phase `M/A/E` (`tools/registry/machinery.ts:309-315`); `lease_machine` action `lease`, phase `M/A/E` (`:683-688`); `get_machinery_status` action `status`, phase `*` (`:184-189`). Neither buy nor lease declares a hand-written `inputSchema`; exported schemas are generated closed fallbacks (`tools/registry.ts:392-428,586-644`) that omit `used`, `financed`, `options`/`optionIds` (PP4-04). `TOOL_ARG_ALIASES` mirrors `equipment_id`→`equipmentId`, `machine_id`→`machineId` (`tools/registry-types.ts:206-269`); `normalizeToolArgKeys` applies at invoke (`:276-305`).
- **Registration / availability predicate.** `machineryToolEntries` (`:180`) is spread into `TOOL_REGISTRY` (`tools/registry.ts:380-429`); no `placeholder`/`available`/`prerequisite` gating on buy/lease; `availableToolsForState` (`:498-517`) admits them in M/A/E with no catalog-state prerequisite other than cash at handler time. `TOOL_BY_NAME` asserts uniqueness (`:431-441`).
- **Handler.** `buy_machine.invoke` resolves `equipmentId` against `context.catalog.equipment.machines` (`:317-330`), parses used/options, computes `costCents` and `leadTimeDays = used ? 0 : equipmentLeadTimeDays(equipment)` (`:331-355`), checks duplicate id/loan limit/cash (`:356-424`), stamps availability and posts the ledger (`:425-483`). `lease_machine.invoke` mirrors this for 12 monthly payments (`:689-838`).
- **Engine mutation.** `buyMachine` appends the machine and records purchase basis (`engine/equipment-acquisition.ts:17-44`); `postLedgerEntry` debits `equipment`/credits `cash` via `applyEffects` (`machinery.ts:463-483`); `leaseMachineCostCents = monthly × 12` (`equipment-acquisition.ts:71-76`).
- **Scheduler / Night caller.** `machineDelivered` (`engine/machinery.ts:390-398`) gates binding via `machineCapabilityVerdict` (`engine/scheduler/machine-capability.ts:93-104`); delivery notices run at Night (`engine/machinery-system.ts:310-314`). `machineryLeaseNight` posts lease payments (`engine/finance/obligations-night.ts:335-383`).
- **Persisted state + invariants.** New machine stores `equipmentId`, `purchaseCostCents`, `condition`, `engineHours`, `fullConditionValueCents`, `resaleValueCents`, `leadTimeDays`, `orderedYearIndex/Day`, `availableYearIndex/Day` (`machinery.ts:430-462`); invariants enforce unique machine ids and non-negative integer money (`engine/state/invariants.ts:795-903`), enforced per tick (`engine/tick.ts:103`).
- **Observation / alert.** `get_machinery_status` exposes `equipmentId`, `delivered`, `availableDay` (`:239-300`); `buildObservation` surfaces pending deliveries as notices. Crop scope is not observed (PP4-02, stage 3).
- **Ledger / NAV settlement.** Purchase posts equipment/cash once; `scoreFarmRun` counts `resaleValueCents` in the machinery NAV bucket (`engine/scoring.ts:461-462,549-571`). No double count with cash because the asset and cash legs are distinct accounts.

Linked findings: PP4-04, PP4-09.
