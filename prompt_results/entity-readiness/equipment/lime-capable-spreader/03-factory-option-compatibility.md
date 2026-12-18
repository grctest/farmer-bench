# Stage 3 — Factory option and compatibility (`lime_spreader_kit`, tractor, operator)

**Stage verdict: Partially functional.** Evidence: source-verified. No runtime probe.

The `lime_spreader_kit` is a real factory option (60,000¢, `requiresCapability: 'fertilize'`) and is refused on a machine lacking `fertilize` at both purchase/configure. `checkMachineConfigure` admits a 75 hp tractor, charges 0.5 h attach and 8 kph travel, and the kitted spreader is required at booking and at dispatch; a kit-less unit is refused `LIME_SPREADER_REQUIRED` / `IMPLEMENT_INCOMPATIBLE`. Partial: the default `apply_lime` auto-bind cannot attach the spreader to a tractor (LM-BIND-LIME).

## Evidence matrix

| Gate | Verdict | Primary source symbol | Evidence class | Note |
|---|---|---|---|---|
| Exposed | Pass | `engine/machinery.ts#MACHINE_FACTORY_OPTIONS` (1228–1268); `tools/registry/machinery-configure.ts#configureMachineToolEntry` (145) | source-verified | Option id, price, weight and capability requirement published and validated. |
| Reachable | Pass | `factoryOptionCapabilityMismatch` (1290–1299); `parseAcquisitionOptions` in buy/lease handlers | source-verified | Wrong-capability option refused before cash moves. |
| Executed | Pass | `checkMachineConfigure` (849–981); `machine-capability.ts#machineCapabilityVerdict` (719–763) | source-verified | Same gate at configure and at dispatch; `configuredAttachmentId` persists. |
| Effective | Pass | `applyLime` + `applyLimeWorkOrder` (Stage 10) | source-verified | Only a kitted, bound spreader can settle a `lime_soil` effect. |
| Observable/recoverable | Pass | `get_machinery_status` `installedOptions`/`configure`/`grounded`/`delivered` | source-verified | Refusals name `buy_machine`/`configure_machine`; `LIME_SPREADER_REQUIRED` is a registered code. |
| Settled/durable | Pass | `buy_machine` option price folded into `costCents`; `configure_machine` price post | source-verified | Option price/weight carried in `configure.installedOptions`/`implementWeightKg`. |
| Repeatable/economical | Partial (technical) | LM-BIND-LIME | source-verified | Manual `attachmentId` binding works; default auto-bind does not. |

## Complete trace

- **Public tool/action + exact schema.** `configure_machine` (domain `machinery`, action `configure`, phase `M/A/E`) reads `machineId`, `attachmentId`/`attachment_id`, `optionIds`/`options`/`option_ids`, `headerId`, `operation`, `implementWeightKg`; `buy_machine`/`lease_machine` read `options`, `option_ids`; `apply_lime` schema includes `spreaderId`/`spreader_id` and `incorporationPlanned`.
- **Registration and availability.** `configureMachineToolEntry` is a separate registry group (`tool-plumbing.md#Systems`), not an alias; `machinery.ts` spreads `auctionToolEntries`/`repairToolEntries`; `TOOL_BY_NAME` uniqueness enforced.
- **Handler.** `configureMachineToolEntry.invoke`: `checkMachineConfigure` with power/capability/header/loader gates (348–386), `resolveFactoryOptions` fail-closed on unknown ids (422–434), `factoryOptionCapabilityMismatch` against machine + stamped attachment capabilities (449–467), persists `installedOptions` and `implementWeightKg` (469–477, 677), charges owner hours/switch time to the bound active order (746–764). Buy path calls `parseAcquisitionOptions` with the machine's capabilities and folds option price into `costCents` (879–892) and stamps `installedOptions` (1211–1222).
- **Engine mutation.** `engine/machinery.ts#checkMachineConfigure` returns `switchHours = 0.5` per attach change, `switchKm = switchHours × 8 kph` (`ATTACH_SWITCH_HOURS` 778, `SWITCH_TRAVEL_KMH` 783, `travelSpeedKphFor` 807); `#MACHINE_FACTORY_OPTIONS` lime kit `weightKg 400`, `priceCents 60_000`, `requiresCapability 'fertilize'`; `#resolveFactoryOptions`, `#factoryOptionsAdjustments`.
- **Scheduler/Night caller.** `machineCapabilityVerdict` lime branch (719–763) resolves `effectData.spreaderId`, requires catalog `kind === 'spreader'`, `capabilities.includes('fertilize')`, `configure.installedOptions.includes('lime_spreader_kit')`, and that the spreader is the bound machine or attachment. `machineServiceOverdue`/lay-up/lease-expiry gates also apply to the attachment (611–714).
- **Persisted state and invariants.** `machine.configure.installedOptions`, `machine.attachmentId`, `order.configuredAttachmentId`; `assertStateInvariants` post-invoke.
- **Observation/alert.** `get_machinery_status` publishes `installedOptions`, `configure`, `grounded`, `delivered`, `hoursUntilService`; refusal codes `LIME_SPREADER_REQUIRED`, `IMPLEMENT_INCOMPATIBLE` registered in `tools/tool-codes.ts`.
- **Ledger/NAV settlement.** `configure_machine` option price is posted through its handler; buy path option price enters the single purchase posting; `fullConditionValueCents` basis unchanged by option weight except compaction seam.
- **Exact source symbols.** `engine/machinery.ts#checkMachineConfigure`, `#MACHINE_FACTORY_OPTIONS`, `#resolveFactoryOptions`, `#factoryOptionCapabilityMismatch`, `#factoryOptionsAdjustments`, `#ATTACH_SWITCH_HOURS`, `#SWITCH_TRAVEL_KMH`; `tools/registry/machinery-configure.ts#configureMachineToolEntry`; `tools/registry-work-order-lime.ts#createLimeWorkOrder` (121–172); `engine/scheduler/machine-capability.ts#machineCapabilityVerdict` (719–763).
- **Evidence class.** source-verified.

## Findings / resolved

- **LM-BIND-LIME** (Medium, open): default booking cannot auto-bind tractor + spreader; see `findings-and-fixes.md`.
- Resolved: kit-less spreader refusal and capability gate — verified at `registry-work-order-lime.ts` 165–172 and `machine-capability.ts` 719–763; do not re-report.

Back to the [pack index](README.md).
