# Findings and fixes

Severity per shared contract. Every claim is **source-verified** unless marked.

## Resolved since prior audit

Prior 09 run is historical. Its two entries:

- **Prior F1 (construct-defect/fire/spill chains not verified end-to-end, Low):**
  partially resolved. Fire and spill seams are live on the shared fleet path
  (`machinery-system.ts#rollMachineFireIgnition`, `#settleMachineSpills`;
  `machinery.ts#recordMachineSpill`, `#containMachineSpill`, `#cleanMachineSpill`)
  and storm/flood callers exist (`events.ts:1192-1230`). Construct-defect
  generation remains unverified (F5). No runtime probe was authorized.
- **Prior NEW-01 (loader misuse uplift and tip hazard reported but never
  settled; caller-declared load, Medium):** **still open**, re-verified as F1.
  `loaderHazardFires` (`application-constraints.ts:2100`) still has no caller;
  `applyMachineWear` accepts `loadT`/`ratedLoadT` (`machinery.ts:266-273`,
  `:307`) but no caller supplies them; `actualLoadT` still comes from the
  caller (`registry/machinery-configure.ts:88`,
  `scheduler/work-orders.ts:652`).

## Critical

None.

## High

None.

## Medium

### F1 - Loader overload wear, misuse hours and tip/rollover hazard are computed but never settled (prior NEW-01)

- **Evidence:** source-verified.
- **Location:** `application-constraints.ts#loaderOverloadWearUpliftPct`
  (`:2063`), `#loaderTipHazardPct` (`:2081`), `#loaderHazardFires` (`:2100`);
  `machinery.ts#applyMachineWear` (`:301`, `loadT`/`ratedLoadT` unused by
  callers); `machine-capability.ts:436-520`; `registry/machinery-configure.ts:88,705-715`;
  `scheduler/work-orders.ts:652-653`.
- **Why it matters:** the verdict's `wearUpliftPct`, `tipHazardPct` and
  `injuryRiskPct` never change machine condition, worker injury, liability or
  NAV. The only overload refusal is at configuration time and trusts the
  caller's `actualLoadT`, so declaring zero skips it. A reckless construct is
  economically free.
- **Exact fix:** derive the booked load from the bound attachment's catalog
  `ratedLoadT` and the construct sub-task instead of the caller argument;
  carry it on the work order; in the scheduler wear pass call
  `applyMachineWear(machine, {..., loadT, ratedLoadT})`; at construct
  completion draw `loaderHazardFires` from a seeded `machinery` coordinate and,
  on a hit, record a worker injury/incident and a liability posting once.
- **Positive regression:** normal-load construct with the correct attachment ->
  zero uplift, no injury, condition change equals the base wear only.
- **Negative regression:** overloaded construct -> wear points rise by
  `(1 + uplift)` exactly once; a forced hazard draw produces one injury and one
  liability posting, not two on replay.

### F2 - Construct work orders carry no sub-task, so attachment suitability and operator safety never gate real work

- **Evidence:** source-verified.
- **Location:** `machine-capability.ts` loader branch requires
  `constructEffect?.subTask !== undefined` (`:430-500`); the
  `construct_structure` effect union has no `subTask`
  (`scheduler/work-orders.ts:343-360`); `createOperationWorkOrder` stamps only
  structureId/conditionGain/requiredAttachmentId/attachmentKind
  (`registry-work-orders.ts:400-460`).
- **Why it matters:** `constructAttachmentGate`, `loaderOverloadWearUpliftPct`
  and `loaderOperatorSafetyGate` are only exercised by the configure tool when
  the agent passes a sub-task; the actual work order can then bind any
  construct-capable attachment (forks for digging, blade for lifting) without
  refusal or price.
- **Exact fix:** stamp a `subTask` on the construct effect (from the order's
  purpose or a required argument) and enforce it in `machineCapabilityVerdict`
  at activation and dispatch.
- **Positive regression:** bucket for `dig` -> accepted; forks for `dig` ->
  `WRONG_ATTACHMENT` refusal naming the suitable set.
- **Negative regression:** a `misuseOverride` booking -> accepted with
  `misuseHoursUpliftPct` applied to wear.

## Low

### F3 - Catalog `suitableConstructTasks` is unread; suitability lives in a duplicated code table

- **Evidence:** source-verified.
- **Location:** `catalog/equipment.ts:131` declares the schema field;
  `ATTACHMENT_CONSTRUCT_SUITABILITY` is hardcoded in
  `application-constraints.ts:1993-2000`. No `suitableConstructTasks` reader
  exists under `src/farmbench`.
- **Why it matters:** editing the catalog cannot change behavior; the two tables
  can drift, and the lat claim that the catalog row is authoritative is not true
  at runtime.
- **Exact fix:** derive `ATTACHMENT_CONSTRUCT_SUITABILITY` from the loaded
  catalog at run creation, or delete the catalog field and document the code
  table as authoritative.
- **Positive regression:** a catalog edit to add `grade` for forks changes the
  gate.
- **Negative regression:** with the shipped catalog the gate verdicts are
  unchanged.

### F4 - Purchased attachments get a phantom 70 L loader fuel tank

- **Evidence:** source-verified.
- **Location:** `loaderFuelStamp` (`tools/registry/machinery.ts:138-153`) keys on
  `kind === 'loader'`; bucket/blade/forks rows are `kind: "loader"` with
  `fuel_capacity_l: null` (`equipment.json:441-528`), so
  `defaultFuelCapacityL('loader')` = 70 (`machinery.ts:1611`) is stamped on each
  purchased attachment (`machinery.ts:1244`, `:1880`).
- **Why it matters:** the prompt's invariant is that attachments share the
  loader's fuel path without separate phantom tanks; the attachment row here is
  itself a bindable machine with a tank.
- **Exact fix:** stamp loader fuel only for the base `skid_loader` id (or rows
  with a real `fuel_capacity_l`), never for attachments.
- **Positive regression:** buying the bucket leaves `fuelTankL` undefined.
- **Negative regression:** buying the skid loader keeps its 70 L tank.

### F5 - No seeded construct-defect outcome

- **Evidence:** source-verified.
- **Location:** `applyInfrastructureConstruction`
  (`infrastructure-assets.ts:1063-1125`) and `applyStructureConstruction`
  (`:1550-1615`) apply a flat gain and stamp the work-order id; there is no
  defect roll. Inspection failure is condition/overdue-driven only
  (`advanceInfrastructureNight`, `:3217+`).
- **Why it matters:** the prompt's "construct-operation defects in ditches,
  culverts, lanes, entrances and fences" cannot be produced by a rushed, wrong-
  attachment or overloaded construct; the worst case "bad construct -> failed
  drainage" needs an inspection failure that is unrelated to the build.
- **Exact fix:** at construct completion, roll a seeded defect on a
  `machinery` coordinate scaled by misuse/overload and stamp
  `constructDefectPct` on the asset; let `inspectInfrastructureAsset` read it.
- **Positive regression:** careful construct -> no defect; asset condition +10.
- **Negative regression:** misuse-overridden construct -> defect stamped, later
  inspection can fail it.

### F6 - Loader attachments cannot be cleaned

- **Evidence:** source-verified.
- **Location:** `CLEANABLE_KINDS` is `new Set(['tillage','planter'])`
  (`tools/registry/machinery-logistics.ts:427`); `clean_implement` refuses other
  kinds with `CLEANING_NOT_APPLICABLE` (`:455-461`).
- **Why it matters:** the upkeep matrix asks to clean soil/crop residue from
  bucket, blade and forks; the only cleanout tool refuses them.
- **Exact fix:** add `loader` to `CLEANABLE_KINDS` (or a dedicated clean action)
  and persist a cleanout stamp.
- **Positive regression:** clean a muddy bucket -> cost posted, stamp written.
- **Negative regression:** a different machine kind still refuses.

### F7 - Infrastructure construct gain requires a second tool call after the paid work order

- **Evidence:** source-verified.
- **Location:** `applyInfrastructureConstruction` is only invoked from
  `repair_infrastructure_asset` when passed a completed work-order id
  (`tools/registry/infrastructure.ts:280-340`); construct completion itself
  (`crop-operations.ts` / `crop-completion.ts`) handles only
  `construct_structure`.
- **Why it matters:** fuel, wear and crew hours are charged when the order
  completes, but the asset receives nothing until the agent performs an extra
  call; abandoning the order leaves a paid, effectless construct.
- **Exact fix:** apply the infrastructure gain at work-order completion like
  the structure path, keeping the idempotency stamp.
- **Positive regression:** completing a construct order raises asset condition
  exactly once.
- **Negative regression:** a repeated completion attempt applies nothing.

## Enhancement summary

| ID | Severity | Disposition |
|---|---|---|
| F1 | Medium | prior NEW-01, still open |
| F2 | Medium | new - no sub-task on construct orders |
| F3 | Low | new - catalog suitability unread |
| F4 | Low | new - phantom attachment tank |
| F5 | Low | new - no construct defect |
| F6 | Low | new - attachments not cleanable |
| F7 | Low | new - construct gain needs a second call |
