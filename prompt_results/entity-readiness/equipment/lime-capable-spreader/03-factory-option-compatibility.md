# Stage 3 — Factory option and compatibility

**Status: Partially functional (source-verified).** The kit is a real,
capability-gated 60,000¢ option with a 400 kg weight stamp and is enforced at
both lime booking and dispatch. The gap is that the 0.5 h attach / 8 kph travel
and the 400 kg hopper capacity are attached to the work order; the 400 kg is only a
reported load count, not a capacity cap (see Stage 6 / F02), and lime activation
cannot bind a spreader that has not already been stamped to a tractor (F04).

## Factory option

- `MACHINE_FACTORY_OPTIONS`
  (`src/farmbench/engine/machinery.ts#MACHINE_FACTORY_OPTIONS`) has:
  `id: 'lime_spreader_kit'`, `label: 'Lime spreader kit'`,
  `requiresCapability: 'fertilize'`, `weightKg: 400`, `priceCents: 60_000`.
- `factoryOptionCapabilityMismatch` is the single authority shared by
  `parseAcquisitionOptions` (buy/lease) and `configure_machine`
  (`src/farmbench/engine/machinery.ts#factoryOptionCapabilityMismatch`). A kit
  ordered on a machine without `fertilize` returns `IMPLEMENT_INCOMPATIBLE` with
  `requiresCapability: 'fertilize'`; an unknown option returns
  `VALIDATION_ERROR` ("unknown factory option"). It is never silently fitted.
- Price: kit price folds into `costCents` at purchase, or 5,000¢/month across the
  12 lease payments; `configure_machine` adds option price and stamps the 400 kg
  `implementWeightKg` for planting-compaction accounting.
- Persisted form: `machine.configure.installedOptions` contains
  `'lime_spreader_kit'`; `machine.configure.implementWeightKg` = 400 (kit only).

## Compatibility and attach

- `checkMachineConfigure` (`src/farmbench/engine/machinery.ts#checkMachineConfigure`)
  refuses `powerHp < requiredPowerHp` with `IMPLEMENT_INCOMPATIBLE`
  ("implement needs 75 hp but the power unit offers …"), refuses an operation the
  implement lacks, and charges switch time:
  `ATTACH_SWITCH_HOURS = 0.5`, `SWITCH_TRAVEL_KMH = 8` →
  `switchHours = 0.5`, `switchKm = 4`. `activateOperationWorkOrder` adds
  `switchHoursPending` and `remainingDistanceKm` to the newly activated order,
  and the scheduler debits `switchHoursPending` from field hours before progress.
- Operator qualification and crew hours: scheduler dispatch runs
  `operatorQualifiedForOperation` (owner/hired hand availability, fatigue,
  certification, 1.5× daily shift cap) and `capacityResourcesForState`; an order
  that cannot bind is queued (`QUEUED`, reason `phase_capacity`) rather than
  discarded.
- Kit-less spreader cannot claim lime capacity at three independent points:
  1. `createLimeWorkOrder` returns `LIME_SPREADER_REQUIRED` (enabling tool
     `configure_machine`) when `installedOptions` omits the kit;
  2. `machineCapabilityVerdict`
     (`src/farmbench/engine/scheduler/machine-capability.ts`) re-checks
     `spreaderCatalog.kind === 'spreader'`, `capabilities.includes('fertilize')`,
     `kitted` and `spreaderBound` on every dispatch;
  3. `apply_lime`'s handler refuses before any inventory or ledger mutation.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `configure_machine` schema admits `optionIds`/`options`, `attachmentId`, `operation`, `implementWeightKg`; option literals published in description | source-verified |
| Reachable | `factoryOptionCapabilityMismatch` reachable from buy/lease/configure; kit price 60,000¢ | source-verified |
| Executed | `configure_machine` persists `installedOptions`; `checkMachineConfigure` computes 0.5 h / 4 km | source-verified |
| Effective | `LIME_SPREADER_REQUIRED` at booking; `IMPLEMENT_INCOMPATIBLE` at dispatch; kit-less truck/spreader refused | source-verified |
| Observable | booking response echoes `workingWidthM`, `hopperLoads`, `limeHopperCapacityKg`, `expectedPhDelta`; `enablingTool` on refusals | source-verified |
| Settled | option price posts once in purchase total / lease schedule | source-verified |
| Repeatable | capability gate is deterministic and catalog-derived | source-verified |

## Trace

- `configure_machine`
  (`src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry`)
  → `resolveFleetBinding` / `checkMachineConfigure` → stamps
  `configure.installedOptions` + `implementWeightKg`; posts option price.
- `apply_lime` → `createLimeWorkOrder`
  (`src/farmbench/tools/registry-work-order-lime.ts#createLimeWorkOrder`) →
  `createOperationWorkOrder` → `maybeActivateCropWorkOrder` →
  `activateOperationWorkOrder` → `machineCapabilityVerdict`.
- `machinePhysicsForOrder` resolves the bound implement's `conditionFactor`.

## Gap (detail in findings-and-fixes.md)

- **F04:** The lime handler records `spreaderId` in `effectData` but
  `maybeActivateCropWorkOrder` forwards only `machineId` and `operatorId` to
  `activateOperationWorkOrder`. A caller-supplied `attachmentId` (admitted by the
  shared schema) is dropped, `resolveMachineBinding` only sees a stamped
  attachment, and if none exists the capability verdict fails and the order can
  drop to `phase_capacity`. The practical path is: buy tractor + spreader, run
  `configure_machine(tractor, attachmentId: spreader)`, then `apply_lime` with
  `spreaderId` + `machineId` + `operatorId`. Documented as a friction/authority
  gap, not an impossibility.
