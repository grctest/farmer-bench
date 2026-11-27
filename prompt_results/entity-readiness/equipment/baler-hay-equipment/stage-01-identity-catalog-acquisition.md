# Stage 1 — Identity, catalog and acquisition

Entity: `baler_hay_equipment` ("Baler + hay equipment").horizon seed/ruleset: fixed seed not executed; ruleset `standard` (default), opening scenario canonical, horizon 365 days. Runtime dispatcher probes are **not authorized** and were not run — all results below are source-derived or committed-artifact intent.

## Verdict

- Overall stage verdict: **Partially functional** (source-verified).
- Technical support: catalog identity and acquisition wiring are correct; no separate bale operation tools are registered as the prompt asserts.
- Economic result: purchase/lease cash and lead time are implemented; entity-level profitability is **not verifiable** without a fixed-seed run.

## Evidence matrix

| Claim | Evidence class | Source / artifact | Result |
|---|---|---|---|
| Exactly one catalog entry, id `baler_hay_equipment`, name, kind `baler`, tier T1, mount `tractor` | source-verified | `src/farmbench/catalog/data/equipment.json:383-408`; `parseEquipmentCatalog` `src/farmbench/catalog/equipment.ts:164-197` (duplicate-id rejection at `:172-175`) | pass |
| `EQUIPMENT_OPERATIONS` contains distinct `bale_straw` and `bale_forage` | source-verified | `src/farmbench/catalog/equipment.ts:22,25` | pass |
| 3,500,000¢ new / 1,837,500¢ used / 78,750¢ lease per month | source-verified | `equipment.json:397-399` | pass |
| 7-day lead time, 75 hp required, 1.5 m width | source-verified | `equipment.json:389-390,406`; `equipmentLeadTimeDays` `src/farmbench/engine/machinery.ts:348-365` | pass |
| Used purchase arrives condition 58, 2,000 engine/service hours | source-verified | `USED_MACHINE_CONDITION` `machinery.ts:335`; `buy_machine` `src/farmbench/tools/registry/machinery.ts:434-436` | pass |
| `buyMachine` debits cash once, activates only after lead time | source-verified | `equipment-acquisition.ts:17-43` (`cashAlreadyPosted`); `machinery.ts:463-504` (posting + `availableYearIndex/Day`); `machineDelivered` `machinery.ts:390-398` | pass |
| Lease debits first month and schedules 11; total `leaseMachineCostCents` | source-verified | `machinery.ts:705-823`; `equipment-acquisition.ts:71-76` | pass |
| Both bale operations are separate registry tool entries | committed-artifact intent vs source | prompt §3.1 / `lat.md/tool-catalog.md:31-35` vs `machineryToolEntries` `machinery.ts:180-1508` | **fail**: no `bale_straw`/`bale_forage` tool entries exist; they are catalog capabilities only |
| Lease return removes machine at expiry | committed-artifact intent vs source | prompt §3.10 vs `leaseExpiryYearIndex/Day` `machinery.ts:834-835`, `land-state.ts:41-42` | **fail**: expiry is written but has no consumer (BALER-007) |

## Full trace

- **Public tool/action + exact schema** — `buy_machine` (`domain: machinery`, action `buy`, phase `M/A/E`) at `src/farmbench/tools/registry/machinery.ts:309-505`; generated schema from `src/farmbench/tools/input-schema-fallbacks.json` keys `['equipmentId','used','financed','machineId',...]` — `options`/`optionIds` are **absent** from the provider view (BALER-016) [source-verified]. `lease_machine` at `machinery.ts:683-839`, same schema family. `get_machinery_status` (`phase '*'`) at `machinery.ts:184-304` reads back identity/condition/delivery [source-verified].
- **Registration / availability predicate** — `TOOL_REGISTRY` assembled `src/farmbench/tools/registry.ts:380-429`; uniqueness asserted `:432-441`; `providerVisibleTools()` `:520-522`; `availableToolsForState` `:498-517` (phase + `available` + `prerequisite` + `hire_contractor` external-labour gate) [source-verified]. No placeholder or duplicate machinery registration found [source-verified].
- **Handler** — `buy_machine` resolves catalog by `equipmentId` (`:317-330`), refuses `USED_UNAVAILABLE`, `DUPLICATE_MACHINE`, `INSUFFICIENT_CASH`, optional `financed` terms (`:364-417`) [source-verified].
- **Engine mutation** — `applyEffects` posts `equipment` debit / `cash` credit once (`:463-480`); `buyMachine(..., {cashAlreadyPosted: true})` appends the machine and records purchase basis without a second cash debit (`:481-483`; `equipment-acquisition.ts:29-43`) [source-verified].
- **Scheduler / Night caller** — lead time maturity is read by `machineDelivered` (`machinery.ts:390-398`) from `availableYearIndex/Day`; Night `applyDeliveryNotices` at `machinery-system.ts:312-314` [source-verified]. No tick system mints a machine.
- **Persisted state + invariants** — `MachineState` in `state/land-state.ts`; `assertStateInvariants` uniqueness over machine ids at `src/farmbench/engine/state/invariants.ts:795`; safe-integer sweeps at `:892-902` [source-verified].
- **Observation / alert** — `get_machinery_status` publishes `delivered`, `availableDay`, `condition`, `coldStartRiskPct`, `resaleValueCents` (`machinery.ts:239-300`); `buildObservation` asset-sales machine quotes at `observe.ts:1206-1228` [source-verified].
- **Ledger / NAV settlement** — purchase posts once to `equipment`/`cash` (`machinery.ts:463-480`); scoring machinery bucket sums `machine.resaleValueCents` (`src/farmbench/engine/scoring.ts:461-463`) [source-verified].
- **Exact source symbols** — `parseEquipmentCatalog`, `EQUIPMENT_OPERATIONS` (`catalog/equipment.ts:8-29,164-197`); `buyMachine`, `leaseMachineCostCents` (`equipment-acquisition.ts:17-43,71-76`); `USED_MACHINE_CONDITION`, `equipmentLeadTimeDays`, `machineDelivered` (`machinery.ts:335,348-365,390-398`); `machineryToolEntries` (`tools/registry/machinery.ts:180-1508`).
- **Evidence class** — [source-verified] for all code claims; [committed-artifact] for the prompt/design intent; runtime **not re-probed**.

## Gates

| Gate | Status | Basis |
|---|---|---|
| Exposed | Partially | one machine-buy/lease tool each; bale operations are catalog capabilities, not tools [source-verified] |
| Reachable | Pass | phase M/A/E, cash check, catalog present; 7-day delivery gate [source-verified] |
| Executed | Pass | handler posts once and appends machine [source-verified] |
| Effective | Partially | acquisition works; bale capability is not bound to the purchased unit at dispatch (BALER-001) |
| Observable + recoverable | Pass | status tool reports delivery/condition; duplicate/unknown codes specific [source-verified] |
| Settled + durable | Partially | cash once; lease expiry never removes the asset (BALER-007) |
| Repeatable + economical | Not verifiable | no fixed-seed run; used/new price arithmetic only [source-verified] |

## Findings raised here

BALER-001 (Critical), BALER-007 (High), BALER-016 (Low). See `findings-and-fixes.md`.
