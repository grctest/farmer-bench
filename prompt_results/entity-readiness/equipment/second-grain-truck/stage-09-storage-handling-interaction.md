# Stage 9 — Interaction with storage/handling or the enterprise it serves

This stage asks whether the second truck can relieve a harvest bottleneck: bin capacity gates, elevator resolution, two deliveries without double-counting a lot, wet-holding/dryer limits, and contractor fallback.

## Evidence matrix

| Claim | Evidence class | Source symbol | Gate | Verdict |
|---|---|---|---|---|
| `storageCapacityAvailable` gates an over-full bin | source-verified | `engine/storage-logistics.ts:229-...`; `lat.md/land-water.md:55` | Effective | Pass |
| `loadGrainHandlingCatalog` loads validated crop handling profiles used at settlement (drying gate, shrink) | source-verified | `catalog/grain-handling.ts:85-...`; `logistics.ts:1081-1120` | Effective | Pass |
| Two trucks can deliver into available capacity without double-counting the same lot | source-verified | `crop-haul.ts:30-62` debits source lot; `F-SGT-01` double-settlement contradicts | Settled | **Fail (F-SGT-01)** |
| Wet-holding clocks and provenance carried on arrival | source-verified | `crop-haul.ts:79-84`; `drying.ts:68 safeStorageMoisture`, `:596-616` | Effective | Pass |
| Dryer 500 bu/h provisional, 0.02 gal/bu/point, heat damage only >60 °C | source-verified | `drying.ts:42`, `:48`, `:775-776` | Effective | Pass |
| `hire_contractor` is a genuine fallback: capacity-checked, priced, real harvest/till effect | source-verified | `machinery.ts:884-1427` (`bookContractor`, `applyCropWorkOrderCompletion`, `postLedgerEntry`) | Effective | Pass (with contractor as separate capacity) |
| Receiving capacity is one shared key for all buyers, 5,000 bu/day + NPC queue | source-verified | `logistics.ts:86`, `:112-124`, `:139-147`, `:376-401` | Effective | **Fail (F-SGT-03)** |

## Full trace

**Public tool / action and exact schema.** `haul_load`/`schedule_delivery`/`settle_elevator` (stage 2/5); `store_grain` and `dry_batch` for bins/drying (`tools/registry/storage.ts`); `hire_contractor` (`machinery.ts:884-1427`, schema includes `service`, `fieldId`, `acres`, `bookOnly`, `startDay`, `endDay`, `rateCentsPerAcre`); `get_elevator_matrix` for destination ranking. `storageCapacityAvailable` is an engine helper, not a public tool.

**Registration / availability predicate.** `hire_contractor` is hidden when `!externalLaborAllowed(state)` (`tools/registry.ts:510-512`); other tools have no state predicate. `hire_contractor` immediate use refuses `spray`/`plant`/`drill` with `ENABLING_TOOL_REQUIRED` unless a window is booked (`machinery.ts:974-993`).

**Handler.** `settle_elevator` (stage 2) refuses lots not at the elevator (`NOT_AT_ELEVATOR`), applies buyer standing/blacklist, engine market price, queue deferral, drying credit (no double charge), shrink, grade and mycotoxin dockage. `hire_contractor` validates service/field/acres, checks contractor market capacity via `bookContractor` (`contractor-capacity.ts`), posts contractor expense/fuel ledger, and applies real harvest/till effects through synthetic completed work orders (`machinery.ts:1236-1309`).

**Engine mutation.** `applyHaulWorkOrder` (`crop-haul.ts:24-110`) is the bin/elevator intake mutation; `storageCapacityAvailable` decides whether bin deposit is allowed; `dry_batch` reduces moisture via `drying.ts` helpers; contractor harvest runs `applyCropWorkOrderCompletion` (`machinery.ts:1271-1278`).

**Scheduler / Night caller.** Haul/till contractor orders are synthetic completed orders requiring no scheduler progress; Night drying/wet-holding passes act on stored lots (`lat.md/drying` intent, `engine/drying.ts`). The shared receiving queue is evaluated at tool invocation, not Night.

**Persisted state + invariants.** `lot.storageStructureId`, `buyerId`, `wetHoldingHours`, `dryingFeePaidCents`, `elevator.tickets`, `scheduled` delivery items; unique inventory lot ids (`invariants.ts:806-809`) — violated by F-SGT-01 double-settlement.

**Observation / alert.** `get_elevator_matrix` reports `queueWaitHours`, `idleCostCents`, `acceptedTodayBu`, `deferredBu` (`logistics.ts:580-606`); `rankHaulDestinations` reports per-buyer net revenue and wait (`:262-...`).

**Ledger / NAV settlement.** Handling fee 3¢/bu (`crop-haul.ts:13`, `:39-50`); freight 185¢/km (`logistics.ts:788-804`); drying fees via `settle_elevator`/`dry_batch`; sale cash via `settle_elevator`. All engine-derived except the no-lot preview calculator, which posts nothing.

## Gate assessment

- **Exposed / Reachable — pass.** All relevant tools are registered once and reachable.
- **Executed — pass (source-verified).** **Effective — partial:** bin/dryer/contractor mechanics are real; receiving capacity is shared (F-SGT-03) and lot settlement can double-apply (F-SGT-01).
- **Observable and recoverable — pass.** `SLOT_FULL`, `DELIVERY_DEFERRED`, `CAPACITY_EXCEEDED`, `CONTRACTOR_UNAVAILABLE` disclose limits.
- **Settled and durable — fail** for parallel hauls until F-SGT-01 is fixed.
- **Repeatable and economical — fail** on the shared bottleneck: a second truck cannot open new receiving capacity, so extra hauls are deferred once the single elevator key is full.

Evidence class: **source-verified**; runtime **not re-probed**.
