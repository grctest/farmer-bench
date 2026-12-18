# Stage 1 — Identity, catalog and acquisition (`corn_header_8row`)

**Stage verdict: Fully functional** (one Medium finding, CH8-USED-NAV, concerns the *value* minted, not the identity/acquisition loop).

Persona: seed `ch8-audit-seed-2026` (recorded, not executed), `standard` ruleset, opening fleet condition 60 / catalog 700,000c anchor, 365-day horizon. Evidence class throughout: **source-verified** unless marked **historical**. Runtime behavior not re-probed.

## Evidence matrix

| Gate | Result | Evidence (file:symbol / lines) | Class |
|---|---|---|---|
| Exposed — one catalog entry | Pass | `catalog/data/equipment.json:810–835` `corn_header_8row`; distinct from `grain_header_20ft` at 776–808 | source-verified |
| Identity / display / mount / size | Pass | `id`, `name: "Corn header (8-row)"`, `kind: header`, `mount: combine`, `working_width_m: 6.1`, `working_speed_kph: 8`, `capabilities: ["harvest"]`, `crop_scope: [corn, corn_early, sorghum, sunflower]` | source-verified |
| Three distinct prices | Pass | `purchase_price_cents: 2200000`, `used_price_cents: 1155000`, `lease_cents_per_month: 49500` — separate JSON fields, consumed by `buy_machine` (new/used) and `lease_machine` (monthly) | source-verified |
| 7-day lead → queued dated delivery | Pass | `lead_time_days: 7`; `tools/registry/machinery.ts#machineryToolEntries` buy_machine 1157–1161 (`availableOrdinal = today + 7`, `availableYearIndex/availableDay`), 1229–1237 stamps the queue; result `deliveryQueuePosition` 1290. `engine/machinery.ts#machineAvailableOrdinal/#machineDelivered` 700–718 gate binding; `engine/machinery-system.ts#applyDeliveryNotices` emits one `MACHINE_DELIVERED` once-keyed notice | source-verified |
| `corn_early` alias only for crop logic | Pass | `headerCoversCrop` is a literal `cropScope.includes(cropId)` (`engine/machinery.ts:984–989`); `corn_early` is a literal scope member, soybean is not. `engine/drying.ts#grainHandlingCropIdFor` 424–426 maps `corn_early → corn` only for handling profile/wet clock | source-verified |
| Condition 60 / 700,000c persisted | Pass | `catalog/data/equipment.json:1033–1037` starting fleet condition 60 / 700,000c; `engine/scenario.ts:587–639` stamps fleet through `withRecomputedResale`, full basis = anchor/condition, persisted resale = engine same-day quote (525,000c), invariant rejects drift above the 700,000c anchor | source-verified |
| Acquire debits cash once, unique id | Pass | `buy_machine` 890–892 price from catalog, 905–907 `nextMachineId` ignores caller `machineId` and echoes it in `ignoredArgs`, 916–927 replay marker returns the existing machine with no second post, 1250–1266 ledger equipment debit / cash credit, 1268–1270 `buyMachine(..., cashAlreadyPosted: true)` | source-verified |
| NAV at acquisition faithful to price | **Partial** | 1,155,000c paid → 478,500c machinery NAV via `realisticResaleValueCents` + `scoring.ts#collectRawSums` — see CH8-USED-NAV | source-verified |

## End-to-end trace

1. **Public tool / schema.** `buy_machine` (domain `machinery`, action `buy`, phase `M/A/E`, order 44), `lease_machine` (order 68), `sell_machine` (order 44.x). The 700,000c/2.2M/1.155M/49,500c figures come from catalog fields, never from tool arguments. `recommendationId` is admitted for `buy_machine` by `tools/input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS` 1365–1375 with snake_case normalization (COMMON-06 resolved). **Class:** source-verified.
2. **Registration / availability.** `tools/registry.ts#TOOL_REGISTRY` → `providerVisibleTools` (968) / `exportToolSchemas` (1157) / `#availableToolsForState` (1054–1088) filters by phase, `isAgentAdmitted`, `available` and `prerequisite`. No placeholder/shadow entry for these tools. **Class:** source-verified.
3. **Handler.** `buy_machine.invoke` reads `equipmentId` from catalog, applies tier gate, `used` flag selects `used_price_cents`, `costCents = price + optionsAdjust.priceCents`, `leadTimeDays = used ? 0 : equipmentLeadTimeDays(equipment)` (7 for this header), `latePlantingWindowVerdict`, then mints a unique machine. **Class:** source-verified.
4. **Engine mutation / state.** `engine/equipment-acquisition.ts#buyMachine` appends the uniquely identified fleet record; `withRecomputedResale`-consistent fields (`fullConditionValueCents`, `resaleValueCents`) are stamped at the mint; lead-time stamps `orderedDay`, `availableDay/YearIndex`, `leadTimeDays`. **Class:** source-verified.
5. **Scheduler / Night caller.** `engine/machinery-system.ts#applyDeliveryNotices` emits `MACHINE_DELIVERED` once the availability ordinal is reached; `machineDelivered` gates every binding (`resolveFleetBinding:116–128`, `scheduler/machine-capability.ts:185`). **Class:** source-verified.
6. **Invariants.** `engine/state/invariants.ts#assertStateInvariants` rejects duplicate machine ids (1356–1376) and non-finite machine resale/cost (1568–1577); `dispatcher.ts:1620` runs it on post-invoke state; `tick.ts#runTick` 116–118 runs it each tick. **Class:** source-verified.
7. **Observation / alert.** `get_observation`/`get_machine_status` publish `resaleValueCents`, `leadTimeDays`, `delivered` and `queuePosition` from the minted result; the delivered notice surfaces the dated activation. **Class:** source-verified.
8. **Ledger / NAV.** Ledger equipment-debit/cash-credit once (1250–1266); machinery NAV bucket sums `machine.resaleValueCents` (`scoring.ts:780–783`). A new header at price 2.2M keeps resale 2.2M until wear; a used header mints 478,500c (CH8-USED-NAV). **Class:** source-verified.

## Resolved since prior audit

- **COMMON-06** (`recommendationId` absent from closed `buy_machine` schema): resolved — `input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS` admits it, normalized to camelCase by the dispatcher (`dispatcher.ts:1361`).
- **GH-04** (opening NAV anchor exceeds immediate quote): resolved — `scenario.ts:587–639` stamps via `withRecomputedResale`; persisted resale never exceeds the catalog anchor.
- **Prior finding "used purchase mints NAV ~59% below price"**: still open (CH8-USED-NAV); the current comment only makes the mint equal the sale quote, it does not restore the price to NAV.

## Findings

- **CH8-USED-NAV** (Medium, Open) — see `findings-and-fixes.md`.

## Verdict rationale

Exposed, reachable, executed, effective, observable and settled all pass for identity and acquisition. The single partial gate is "economical/value faithful" at acquisition: the cash/NAV asymmetry is a disclosed friction in code comments but not in an agent-visible ledger line. No runtime probe was performed, so no dispatcher success is claimed.

Back to the [pack index](README.md).
