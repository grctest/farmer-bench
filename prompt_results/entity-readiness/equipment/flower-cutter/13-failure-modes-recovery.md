# Stage 13 — Failure modes and recovery

**Stage verdict: Fully functional** (every exercised guard is specific and non-destructive; no cash mint, duplicate asset, half-applied cut or stranded order was found in source).

## Evidence matrix

| Guard | Specific code / behavior | Source |
|---|---|---|
| Seven-day lead not cleared | `LEAD_TIME_EXCEEDS_HORIZON`; order stays `queued`, `MACHINE_NOT_DELIVERED` until `machineDelivered` | `machinery.ts#buy_machine` (974), `machine-capability.ts#machineCapabilityVerdict` (234) |
| Out-of-scope crop on a real harvest | `CROP_SCOPE_MISMATCH` with crop + scope and `enablingTool: configure_machine` | `machine-capability.ts:520–560` |
| Combine / generic mower substitute | `IMPLEMENT_INCOMPATIBLE` "grain combine header cannot harvest ornamental flowers" / "flower harvest requires a bound flower-scoped cutter" | `machine-capability.ts:863–899`; `application-constraints.ts#flowerHarvestHeaderAllowed` |
| Mud / frost / rain on bloom | wear ×2.5 / ×1.6, `trafficOverride` pause or priced forced work, grade damage persisted rather than silent success | `machinery.ts#weatherWearMultiplier`, `#terrainFuelUplift`; `flower-quality.ts#flowerHarvestGrade` |
| Cooler unavailable / full | cut queues with `COOLING_REQUIRED` + enabling tool; `hold_flowers` returns `COOLER_FULL` with remaining count | `crop-completion.ts:1459–1492`; `infrastructure-assets.ts#flowerCoolerCapacityGate`; `storage.ts#holdFlowers` |
| Missing or unqualified crew | `WORKER_NOT_EMPLOYED`, `OPERATOR_EXHAUSTED`, `PPE_REQUIRED` with `hire_worker`/`buy_ppe`; `operatorQualifiedForOperation` refuses unqualified hand | `labor.ts#postFlowerCutLabour`; `scheduler/index.ts#operatorQualifiedForOperation` |
| Dry tank / grounded / overdue service / cold start | `FUEL_EMPTY`, `MACHINE_OUT_OF_SERVICE` (grounded), `DUE_SERVICE`, `COLD_START_REFUSED`, each with enabling tool | `machine-capability.ts:185–305` |
| Rejected repair quote / sale | repair refuses vendor/skill/parts/cash before posting; auction failed reserve leaves cash untouched and stamps `not_sold` | `machinery-repair.ts#repair_machine`; `machinery-auction.ts#auctionToolEntries` |
| Invariants across failure and retry | `assertStateInvariants` on post-invoke state; once-key ledger guards; idempotent buy/hold/repair markers | `dispatcher.ts:1620`; `ledger.ts#hasLedgerOnceKey`; `crop-completion.ts` posting keys |

## Complete trace

- **Public tool/action and exact schema.** The refusal codes above are emitted from `buy_machine`, `lease_machine`, `activate_work_order`, `resume_work_order`, `harvest_field`, `hold_flowers`, `refuel`, `repair_machine`, `lay_up_machine`, `sell_machine` and auction tools.
- **Registration and availability predicate.** All guards live in the shared handler/engine authorities (`machineCapabilityVerdict`, `checkMachineConfigure`, `postFlowerCutLabour`, `flowerCoolingGate`, `flowerCoolerCapacityGate`, `assertStateInvariants`), so a direct dispatcher call and a scheduler dispatch enforce the same gate.
- **Handler → engine mutation on refusal.** `applyFlowerHarvestCompletion` returns state with only a notice for a cooling or labour refusal — no lot, no cut-counter advance, no cash line; `activate_work_order` returns the unchanged order on a failed verdict; buy/lease return unchanged state on late/duplicate/cash failures; `holdFlowers` returns unchanged state on `COOLER_FULL`.
- **Scheduler/Night caller.** `failCropSettlement` converts a thrown completion into a specific failure notice without partially applying the cut; night recovery notices name enabling tools for breakdown/weather pauses; `assertStateInvariants` runs at effect/tick boundaries and post-invoke (resolved).
- **Persisted state and invariants.** Unchanged on refusal; `assertStateInvariants` holds; once-key ledger guards prevent a retry from double-posting.
- **Observation/alert.** Each refusal names a registered enabling tool; `enablingToolCoverageReport` validates those names against `providerVisibleTools()`.
- **Ledger/NAV settlement.** No posting on refusal; no minted cash, duplicated asset or stranded order found in source.
- **Exact source symbols.** `scheduler/machine-capability.ts#machineCapabilityVerdict`; `machinery.ts#checkMachineConfigure`, `#machineDelivered`, `#machineGrounded`; `labor.ts#postFlowerCutLabour`; `crop-completion.ts#applyFlowerHarvestCompletion`; `infrastructure-assets.ts#flowerCoolingGate`, `#flowerCoolerCapacityGate`; `storage.ts#holdFlowers`; `dispatcher.ts:1620`; `ledger.ts#postOnceKeyedLedgerEntry`.

## Caveat

The `cut_flowers` operation (FC-H1) also fails safely — `applyCropWorkOrderCompletion` would throw "no harvest effect" and `failCropSettlement` would mark it failed — so it does not corrupt state, but the advertised capability is still dead. No runtime retry path was probed.

Back to the [pack index](README.md).
