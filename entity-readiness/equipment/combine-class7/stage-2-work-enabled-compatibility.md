# Stage 2 — Work enabled and compatibility (power, mount, crop scope, headers/options)

**Stage verdict:** Partially functional. Capability binding and header crop-scope gates are live, but the advertised 18% `headerMismatchOutcome` loss is only *disclosed* on rejection and never realized. All evidence `source-verified`; runtime `not re-probed`. Seed 7 / `standard` / canonical opening / 365-day horizon.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| Combine carries `harvest`/`unload_grain`/`transport_machine` and a 350 bu tank | `catalog/data/equipment.json#machines[id=combine_class7]`; `catalog/equipment.ts#MachineSchema:87-125` | `source-verified` | Exposed | Pass. Note the 350 bu field is catalog-only — see `CC7-002` |
| `checkMachineConfigure` validates power/capability and charges header switch 1 h / 8 km | `engine/machinery.ts#checkMachineConfigure:463-524`, `#HEADER_SWITCH_HOURS:433`, `#SWITCH_TRAVEL_KMH:436` (`switchKm = round(switchHours × 8)` at `:520`) | `source-verified` | Executed | Pass — header change yields `switchHours=1`, `switchKm=8`; attachment-only change is 0.5 h / 4 km |
| Header crop-scope gate (preview, activation, order creation) | `engine/machinery.ts#headerCoversCrop:527-532`; `tools/registry/machinery-configure.ts:120-137` (only when `cropId` supplied); `tools/registry-work-order-harvest.ts:110-140`; `engine/scheduler/machine-capability.ts#harvestImplementCoversCrop:50-59` | `source-verified` | Reachable / Executed | Pass — `corn_header_8row` scope `[corn,corn_early,sorghum,sunflower]`; a grain header on corn is refused `IMPLEMENT_INCOMPATIBLE` |
| 18% mismatch outcome reaches graded bushels | `engine/harvest.ts#HEADER_MISMATCH_LOSS_PCT:263`, `#headerMismatchOutcome:280-294`, `#effectHeaderMismatch:297-302`; `engine/scheduler/machine-capability.ts:183-199` | `source-verified` | Effective | Fail — `machineCapabilityVerdict` rejects (`ok:false`) and merely reports `mismatchLossPct:18`; `effectData.headerMismatch` is never set by `registry-work-order-harvest.ts:220-231`, so `harvestToInventory`'s mismatch branch (`:430-456`) is unreachable from the public harvest path. `CC7-009` (Low) |
| Matched header produces persisted grain through `harvestToInventory` | `engine/crop-completion.ts#applyHarvestCompletion:995-1162`, `#harvestToInventory` call `:1152` → `engine/harvest.ts#harvestToInventory:418-476`; lot id `L-${order.id}` `:1153` | `source-verified` | Effective / Settled | Pass — integer quantity/value, graded via `grade`/`testWeight`, stamped `combineLossApplied: true` `:1162` (see `CC7-001`) |
| Grounding / delivery / capability gate at activation and auto-dispatch | `engine/scheduler/machine-capability.ts#machineCapabilityVerdict:68-219` (`machineGrounded` `:81`, `machineDelivered` `:93`, header scope `:169-201`); `tools/registry-work-order-activation.ts:113-149,834-869`; `engine/scheduler/capacity.ts:65,91` | `source-verified` | Reachable | Pass — condition 60 combine is above `GROUNDED_CONDITION=40` and delivered from day 1 |
| Factory options fail closed | `engine/machinery.ts#resolveFactoryOptions:715-725`; `tools/registry/machinery-configure.ts:171-246,273-279` | `source-verified` | Effective | Pass — unknown ids and capability-mismatched options rejected; cash posted via `applyEffects` |

## Full end-to-end trace

- **Public tool / exact schema:** `configure_machine` (`action: configure`, `phase: M/A/E`, generated closed schema keys include `machineId`/`machine_id`, `headerId`, `cropId`/`crop_id`, `operation`, `options`/`option_ids`, `implementWeightKg`/`implement_weight_kg`, `ballastKg`, `tyrePressureKpa`; `tools/input-schema-fallbacks.json#configure_machine`). `harvest_field` (work-order variant) carries `headerId`/`header_id`/`header`, `cylinderConcaveMm`, `fanRpm`, `groundSpeedKph`, `rotorSpeedRpm`, `sieveOpeningMm`, `trafficOverride`.
- **Registration / availability predicate:** `configureMachineToolEntry` is spliced into `machineryToolEntries` once (`tools/registry/machinery.ts:679`); harvest work-order entries are in `tools/registry-work-orders.ts`; uniqueness asserted at `tools/registry.ts:432-441`; no `available`/`prerequisite` on these tools, so reachable in M/A/E.
- **Handler:** `configureMachineToolEntry.invoke` (`tools/registry/machinery-configure.ts:28-424`); work-order builder `tools/registry-work-order-harvest.ts:274-303`; activation `tools/registry-work-order-activation.ts:95-149`.
- **Engine mutation:** header/attachment stamped on `machine.headerId` and `machine.configure.headerId` (`machinery-configure.ts:315-334`); switch distance added to the bound order's `totalDistanceKm`/`remainingDistanceKm` (`:379-388`); harvest work order stores settings on `effectData` (`registry-work-order-harvest.ts:220-231`).
- **Scheduler / Night caller:** activation calls `machineCapabilityVerdict`; auto-dispatch calls the same gate (`engine/scheduler/machine-capability.ts:62-66` doc); `applyMachineWear` on completed orders at `engine/scheduler/index.ts:1597-1608`.
- **Persisted state + invariants:** `machine.headerId`, `machine.configure`, `workOrders[].effectData`, `inventory` lot `L-<orderId>`; `assertStateInvariants` checks unique bound machine IDs (`invariants.ts:842`) and non-negative safe-integer lot values (`:892-895`).
- **Observation / alert:** `get_machinery_status` reports `headerId`, `attachmentId`, `calibrationDays` (`tools/registry/machinery.ts:288-290`); alerts name `activate_work_order` / `configure_machine` on rejected orders.
- **Ledger / NAV settlement:** lot value from `harvestToInventory` feeds graded bushels and receivables; option prices post `equipment`/`cash` once (`machinery-configure.ts:340-358`).
- **Callers / rollback / duplicates / units:** mismatched header returns unchanged `state` with `IMPLEMENT_INCOMPATIBLE` + `enablingTool: configure_machine`; no caller-supplied price; settings bounded concave 0..30 / fan 400..1500 / speed 2..12 (`registry-work-order-harvest.ts:181-219`), which is wider than `COMBINE_SETTING_WINDOWS` — intentional so out-of-window settings can be priced (via the alternate model, `CC7-001`).

## Finding references

- `CC7-009` — 18% header-mismatch loss is disclosure-only, never realized (Low).
- `CC7-001` — the persisted lot is stamped `combineLossApplied: true`, disabling the advertised settings/calibration settlement branch (High; stage 4).
- `CC7-002` — 350 bu grain tank and `unload_grain` tool are unwired (High; stages 5/9).
