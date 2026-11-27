# Stage 1 — Identity, catalog and acquisition

**Stage verdict:** Fully functional (advertised catalog identity, prices, lead-time gate and cash-accurate single-posting purchase/lease are all source-verified). One economic caveat is recorded separately as SPS-60-05 (starting-fleet basis), which belongs to stage 10 but is flagged here.

**Evidence class:** source-verified throughout; committed-artifact only where the published reference is mentioned; no runtime probe.

## Evidence matrix

| # | Material claim | Class | Source symbol (file:line) | Gate | Result |
|---|---|---|---|---|---|
| 1.1 | `sprayer_pull_60ft` loads exactly once with name/kind/tier/mount | source-verified | `src/farmbench/catalog/data/equipment.json:140-157`; `equipment.ts#parseEquipmentCatalog:164` (`byId` duplicate throw at :172-174) | Exposed | Pass |
| 1.2 | `spray` is a valid operation; implement is a sprayer T1 | source-verified | `equipment.ts#EQUIPMENT_OPERATIONS:8-29` (`spray` at :12); `equipment.json:141-143,157` (kind `sprayer`, tier `T1`, `capabilities:["spray"]`) | Exposed | Pass |
| 1.3 | Prices 2,200,000¢ new / 1,155,000¢ used / 49,500¢ lease; 7-day lead | source-verified | `equipment.json:154-156,163` | Exposed | Pass |
| 1.4 | 75 hp required, 18.3 m width, 7 ac/h, null onboard fuel capacity | source-verified | `equipment.json:145-151,164` | Reachable | Pass (catalog); consumed later — see stages 2 and 5 |
| 1.5 | Parser validates machine ranges, tractor-implement power chain, operation coverage | source-verified | `equipment.ts#validateMachine:200`, `#assertNoOrphanImplements:224`, `#assertOperationCoverage:245` | Executed | Pass |
| 1.6 | Starting fleet unit condition 60, 800,000¢ catalog resale anchor, null engine hours | source-verified | `equipment.json:925-929`; `scenario.ts:346-374` | Settled | Pass as catalog; basis caveat SPS-60-05 |
| 1.7 | `buy_machine` presents used condition 58 / 2,000 h and new condition 100 / 0 h | source-verified | `registry/machinery.ts:333-355,430-445`; `machinery.ts#USED_MACHINE_CONDITION:335` (=58) | Effective | Pass |
| 1.8 | 7-day lead gates activation and emits a Night delivery notice | source-verified | `machinery.ts#equipmentLeadTimeDays:348`, `#machineDelivered:390`; `registry/machinery.ts:426-429,453-461`; `machinery-system.ts#applyDeliveryNotices:843-859` | Executed | Pass |
| 1.9 | Cash debited exactly once; `buyMachine` reuses `cashAlreadyPosted` | source-verified | `registry/machinery.ts:463-483`; `equipment-acquisition.ts#buyMachine:17-44` | Settled | Pass |
| 1.10 | Lease posts month 1, schedules months 2–12, lead time applied | source-verified | `registry/machinery.ts:682-838` (`leaseMachineCostCents` at :71-76) | Settled | Pass (expiry gap SPS-60-08) |
| 1.11 | Duplicate IDs and insufficient cash are non-destructive rejections | source-verified | `registry/machinery.ts:359-363,418-424` | Observable+recoverable | Pass |

## Full end-to-end trace

**Public tool/action + exact schema.** `buy_machine` (domain `machinery`, action `buy`, phase `M/A/E`, order 44), `lease_machine` (action `lease`, phase `M/A/E`, order 68), `sell_machine` (action `sell`, phase `M/A/E`, order 45), `get_machinery_status` (action `status`, phase `*`, order 43) in `registry/machinery.ts:180-184,306-315,511-516,681-688`. Schemas are generated closed-shaped but `additionalProperties: true` with `machine_id`/`equipment_id` aliases (`tools/input-schema-fallbacks.ts:404-436,774`; `registry.ts#TOOL_REGISTRY:380-428`). Required key `equipmentId` is admitted.

**Registration / availability predicate.** `TOOL_REGISTRY` assembled once from `machineryToolEntries` (`registry/machinery.ts:180`; `registry.ts:60,169,380`); uniqueness asserted at `registry.ts#TOOL_BY_NAME:432-441`; `providerVisibleTools()` hides only `placeholder === true` (`registry.ts:520`), and these tools are not placeholders; `availableToolsForState()` filters by phase and `available`/`prerequisite` (`registry.ts:498-516`) — none restrict machinery by opening state, so the starting fleet is reachable. No second `buy_machine`/`spray` registration exists (source-verified by name scan).

**Handler.** `buy_machine.invoke` looks up catalog equipment, computes `costCents`, `leadTimeDays`, `machineId`, optional financing and posts via `applyEffects` before calling `buyMachine` with `cashAlreadyPosted: true` (`registry/machinery.ts:315-504`). `lease_machine.invoke` posts month 1 rent, schedules 11 `lease_payment` items and stamps the machine (`registry/machinery.ts:689-838`).

**Engine mutation.** `buyMachine` appends a `MachineState` and records purchase basis (`equipment-acquisition.ts:17-44`); `withRecomputedResale` / `recordPurchaseBasis` keep resale and tax basis consistent (`machinery.ts#withRecomputedResale:286`).

**Scheduler/Night caller.** Lead-time arrival is predicate-gated (`machineDelivered`); the Night machinery tick emits `MACHINE_DELIVERED` when the available ordinal equals today (`machinery-system.ts:843-859`). No acquisition helper runs in the tick loop — `equipment-acquisition.ts:1` declares acquisition helpers intentionally tool/test-driven (source-verified).

**Persisted state + invariants.** `machineId`/`equipmentId`, `condition`, `engineHours`, `fullConditionValueCents`, `resaleValueCents`, `leadTimeDays`, `orderedYearIndex/Day`, `availableYearIndex/Day` on `MachineState` (`engine/state/land-state.ts:36-51`; `foundation-seams.ts:290-294`); `assertStateInvariants` enforces machine-ID uniqueness and safe-integer fields (`state/invariants.ts:795`; `invariants-foundation.ts:302-305`).

**Observation/alert.** `get_machinery_status` reports condition, hours, grounded/delivered, availableDay, readyTick and calibrationDays (`registry/machinery.ts:239-259,288`); delivery notice above names the machine.

**Ledger/NAV settlement.** `buy_machine` posts `equipment` debit / `cash` credit once (`:463-480`); `sell_machine` posts cash/equipment/gain/loss once (`:559-610`); `scoreFarmRun` folds `machine.resaleValueCents` into the machinery bucket and `receivables` separately (`scoring.ts:461-488`). Starting-fleet value factor 0.6 (`scenario.ts:42,356-364`) is finding SPS-60-05.

**Exact source symbols.** `catalog/equipment.ts#parseEquipmentCatalog:164`, `#EQUIPMENT_OPERATIONS:8`, `#MachineSchema:87`, `#StartingMachineSchema:128`; `catalog/data/equipment.json:140-165,925-929`; `engine/equipment-acquisition.ts#buyMachine:17`, `#sellMachine:47`, `#leaseMachineCostCents:71`; `engine/machinery.ts#USED_MACHINE_CONDITION:335`, `#equipmentLeadTimeDays:348`, `#machineDelivered:390`; `tools/registry/machinery.ts#machineryToolEntries:180`; `engine/scenario.ts:346-374`; `engine/scoring.ts:461`.

## Findings raised here
- SPS-60-05 (High) — starting-fleet basis caveat (carried to stage 10).
- SPS-60-08 (Medium) — lease term expiry not persisted/consumed (carried to stage 10).
