# Stage 3 — Factory option and compatibility

**Stage verdict:** Partially functional (`LCS-001`, `LCS-002`, `LCS-003`, `LCS-004`, `LCS-006`). All evidence `source-verified`; runtime `not re-probed`.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| `lime_spreader_kit` is a real option: 60000¢, 400 kg, requires `fertilize` | `engine/machinery.ts#MACHINE_FACTORY_OPTIONS:678-712` (option at `:694-699`: `requiresCapability: 'fertilize'`, `weightKg: 400`, `priceCents: 60000`); `#resolveFactoryOptions:715-725` fails closed on unknown id | `source-verified` | Exposed / Effective | Pass for the constant itself — note the 400 is **stamped weight for compaction**, not a hopper capacity |
| Configure gate refuses incompatible options | `tools/registry/machinery-configure.ts#configureMachineToolEntry:171-242` (requiresCapability checked against `stampedRec.capabilities` at `:220-241`); price posted `:337-359`; `engine/machinery.ts#checkMachineConfigure:463-524` validates 75 hp and `fertilize` operation | `source-verified` | Executed / Effective | Pass — tractor 75 hp + attachment `lime_capable_spreader` + `operation:'fertilize'` is admitted; a non-fertilize attachment is refused `IMPLEMENT_INCOMPATIBLE` |
| Ac buying path applies the same capability gate | `tools/registry/machinery.ts#parseAcquisitionOptions:136-166` resolves ids only; no `requiresCapability` check at `:157`; `buy_machine:344-354` and `lease_machine:713-725` fold price/weight | `source-verified` | Executed | **Fail — `LCS-003`** — `buy_machine utility_tractor_75 options:['lime_spreader_kit']` charges 60000¢ despite `capabilities:['transport_machine']` |
| Provider schema can express the option on buy/lease | `tools/input-schema-fallbacks.json#buy_machine/#lease_machine` omit `options`; closed schema `registry.ts:242-256`; handler reads at `machinery.ts:141` | `source-verified` | Exposed | **Fail — `LCS-004`** (configure schema does include `options`, buy/lease do not) |
| 0.5 h attach and 8 kph travel accrue to a bound order | `engine/machinery.ts#ATTACH_SWITCH_HOURS:431`, `#SWITCH_TRAVEL_KMH:436`, `#checkMachineConfigure:514-521` (`switchHours`, `switchKm`); `machinery-configure.ts:361-391` adds `check.switchKm` to the bound active order's distance | `source-verified` | Effective | Pass — unbound configure is `plannedOnly:true` and accrues nothing |
| Operator qualification and crew hours bind or queue | `tools/registry-work-order-activation.ts:150-189` (worker exists/employed, owner availability/fatigue); `engine/scheduler/capacity.ts#capacityResourcesForState:80-104`; `registry-work-order-lime.ts#maybeActivateCropWorkOrder:174-177` (`QUEUED` with `activate_work_order`) | `source-verified` | Reachable | Pass — no hidden caller-forged operator; `NO_OPERATOR` specific code |
| Kit-less spreader cannot claim lime capacity | only `createLimeWorkOrder:121-159` checks `kind === 'spreader'` and only when `spreaderId` is supplied; `machineCapabilityVerdict` (`scheduler/machine-capability.ts:97-120`) checks bound-equipment capability only for `spray`/`harvest`; no code reads a configured kit id at lime settlement | `source-verified` | Effective | **Fail — `LCS-001`, `LCS-002`** |
| Option value survives resale/NAV | configure posts 60000¢ to `equipment`/`cash` (`machinery-configure.ts:340-358`) but does **not** raise `fullConditionValueCents`/`resaleValueCents`; `scoring.ts:461-462` sums stored resale | `source-verified` | Settled | **Fail — `LCS-006`** (kit added after purchase is lost at disposal) |

## Full end-to-end trace

- **Public tool / action + exact schema:** `configure_machine` (`action configure`, `M/A/E`; generated schema includes `machineId`, `attachmentId`, `operation`, `options`/`optionIds`/`option_ids`, `implementWeightKg`, `ballastKg`, `tyrePressureKpa`, `cropId`); `buy_machine`/`lease_machine` option args accepted by dispatch but absent from provider schema (`LCS-004`); `apply_lime` (`action lime`, `M/A/E`, generated schema includes `spreaderId`/`spreader_id`, `tonsPerAcre`, `incorporationPlanned`).
- **Registration / availability predicate:** `configureMachineToolEntry` spread into `machineryToolEntries` at `tools/registry/machinery.ts:679`; `apply_lime` at `tools/registry/field-work.ts:360-370`; one entry each, provider-visible, no `available`/`prerequisite` predicate.
- **Handler:** `machinery-configure.ts:28-423`; `createLimeWorkOrder` `registry-work-order-lime.ts:20-188`; activation `registry-work-order-activation.ts:80-189`.
- **Engine mutation:** `checkMachineConfigure` (`engine/machinery.ts:463-524`); `factoryOptionsAdjustments` (`:728-737`); `applyEffects` option posting (`machinery-configure.ts:341-358`); work-order distance stamp (`:379-388`); `createOperationWorkOrder` + `maybeActivateCropWorkOrder` (`registry-work-orders.ts`).
- **Scheduler / Night caller:** scheduler binds/activates via `machineCapabilityVerdict` (`engine/scheduler/machine-capability.ts`) and `operatorQualifiedForOperation` (`scheduler/index.ts`); no Night caller for configure.
- **Persisted state + invariants:** `machine.configure.implementWeightKg`, `machine.attachmentId`, `workOrders[].remainingDistanceKm`, `order.effectData.spreaderId`; invariants `state/invariants.ts:475-535` (operation/effectData coupling, lime rate finite), `state/invariants-foundation.ts:743-749` (spreaderId bounded, incorporation boolean).
- **Observation / alert:** `get_machinery_status.configure` surface is not published directly, but `attachmentId` and `resaleValueCents` are (`machinery.ts:289,291`); `apply_lime` booking result carries `warnings:['lime_spreader_unspecified:legacy_full_credit_provisional_pending_M9_09']` when `spreaderId` is omitted (`registry-work-order-lime.ts:178-187`).
- **Ledger / NAV settlement:** 60000¢ `equipment` debit / `cash` credit on configure (`machinery-configure.ts:340-358`); field-edge switch distance accrues to the order, not cash; NAV machinery bucket `scoring.ts:461-462`.
- **Exact source symbols / evidence class:** all `source-verified`; no runtime probe.
- **Callers / rollback / duplicates / economics:** `resolveFactoryOptions` has live callers in both acquisition tools and configure; `checkMachineConfigure` is called by configure and activation (`resolveMachineBinding`); rejected option/attachment returns unchanged state; option price is never caller-supplied.

## Finding references

- `LCS-001` — optional spreader gate grants full pH credit when `spreaderId` omitted (High; historical `M-58-2`).
- `LCS-002` — activation gate never enforces `fertilize` capability on bound machine/attachment (High).
- `LCS-003` — acquisition path omits factory-option capability check (High).
- `LCS-004` — buy/lease provider schema omits `options` (Low).
- `LCS-006` — post-purchase kit value lost at resale/NAV (Medium).
