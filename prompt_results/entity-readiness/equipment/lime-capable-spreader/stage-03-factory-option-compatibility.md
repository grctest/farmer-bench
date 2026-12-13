# Stage 3: Factory option and compatibility

Verdict: **Functional**.

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Factory option | `src/farmbench/engine/machinery.ts#MACHINE_FACTORY_OPTIONS` (`machinery.ts:1289-1329`): `lime_spreader_kit` requires capability `fertilize`, weight 400 kg, price 60,000¢. |
| Option gate | `#factoryOptionCapabilityMismatch` (`machinery.ts:1351-1360`) is shared by purchase, lease and configure; a kit on a machine without `fertilize` is refused, not silently fitted. |
| Kit consumption | `createLimeWorkOrder` requires `spreaderMachine.configure?.installedOptions` to include `lime_spreader_kit` (`registry-work-order-lime.ts:159-167`). |
| Configure gate | `src/farmbench/engine/machinery.ts#checkMachineConfigure` (`machinery.ts:885-1017`): 75 hp requirement, capability check, 0.5 h attach / 8 kph travel. |
| Activation parity | `machineCapabilityVerdict` `lime_soil` branch requires a bound, kitted `spreader` with `fertilize` (`machine-capability.ts:731-764`); shared by `activate_work_order` and dispatch. |
| Tractor | `utility_tractor_75` is 75 hp and exactly meets the requirement; a smaller unit is refused. |
| Operator | `operatorQualifiedForOperation`; `fertilize` maps to the `machine_operator` specialty (`scheduler/index.ts:252`). |
| Attach cost | `switchHoursPending` accrues 0.5 h and 8 km, consumed by the scheduler before productive hours (`scheduler/index.ts:1084-1099`; `machinery-configure.ts:622-640`). |
| Persisted state | `machine.configure.installedOptions`, `implementWeightKg`; order `configuredAttachmentId`, `switchHoursPending`, `totalDistanceKm`. |
| Observation | `configure_machine` result `optionsApplied`, `switchHours`, `switchKm`, `preWorkQuote`. |
| Ledger / NAV | Option price folds into the purchase/lease payments; weight is a fuel/compaction input. |
| Evidence class | source-verified. |

## Assessment

The kit is a real priced factory option with a capability requirement and a
400 kg weight stamp. A spreader without it cannot book lime (`LIME_SPREADER_REQUIRED`
with `enablingTool: configure_machine`), and a non-spreader cannot claim lime
capacity just because the fleet owns one. A 75 hp tractor is admitted (exactly
at the requirement) and switch time/distance are charged to the order.

## Gaps

None. The kit's 400 kg is a weight stamp, not a hopper cap; that is stage 6 /
finding **LIME-HOPPER-CAP**.
