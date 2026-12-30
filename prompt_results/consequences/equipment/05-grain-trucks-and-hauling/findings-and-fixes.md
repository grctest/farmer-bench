# Findings and fixes — grain trucks and hauling

Re-derived from the current tree on 2026-12-28. Every finding is **source-verified**; none is runtime-probed.

## Resolved since prior audit

The prior report carried one item:

| Prior finding | Current status | Current evidence |
|---|---|---|
| F-01 — `src/farmbench/engine/machinery-system.ts#rollMachineFireIgnition` present but not exported | **Resolved (non-defect)** | The helper is intentionally module-local and has a live caller in the Night pass (`createMachinerySystem` calls it at the start of every Night tick, then routes the returned set through `applyMachineFireDamage` and `settleMachineFireLoss`). The cited anchor is an internal `machinery-system.ts` function, not a public facet member, so export is not required for reachability. The fire path is implemented end to end (`rollMachineFireIgnition` → `applyMachineFireDamage` → `settleMachineFireLoss` → `settleMachineFireCleanup` / `settleMachineFireCleanupsAtNight`), with per-fire once-keys. |

No other prior finding remains open; the prior report asserted no gaps beyond that export note.

## Critical

None.

## High

### F-01 — Haul-path grain spill seam has no live caller

- **Severity:** High
- **File / symbols:** `src/farmbench/engine/crop-haul.ts#haulSpillRecordId`, `#recordHaulSpill`,
  `#containHaulSpill`, `#haulSpillContained`
- **Caller chain:** none. Searching `src/` finds only the definitions; no engine system, scheduler hook or tool
  handler calls them.
- **Persisted before/after:** would append a `waste.spills` record (`id: HAUL-SP-<orderId>`, `material: 'grain'`,
  `quantity` bu, `reportingThresholdStatus: 'unconfigured'`) and later stamp `containedAt`; as shipped, neither
  happens.
- **Ledger / NAV effect:** none — no loss, no containment cost, no contamination posting.
- **Evidence class:** source-verified.
- **Fix:** wire the release into `applyHaulWorkOrder` (`effectData.bushels − hauledBushels` shortfall or a seeded
  road-event draw) so a partial or spilled load calls `recordHaulSpill` and the recovery tool calls
  `containHaulSpill`; then add a match in `settleMachineSpills`-style Night settlement to charge a containment fee.
- **Positive regression:** a haul with a seeded spill records `HAUL-SP-<orderId>`, blocks a second release for the
  same order, and posts containment once when `containHaulSpill` is invoked.
- **Negative regression:** a clean haul produces no `waste.spills` entry and `haulSpillContained` reads true
  without any new ledger row.

### F-02 — Trailer-bed carryover gate is unreachable and its recovery tool does not exist

- **Severity:** High
- **File / symbols:** `src/farmbench/engine/crop-haul.ts#trailerBedsFor`, `#trailerCarryoverBlocked`,
  `#recordTrailerBedCleanout`, `#TRAILER_CLEANOUT_ENABLING_TOOL` (`'clean_trailer_bed'`),
  `#TRAILER_CARRYOVER_DOCK_RATE` (declared, never read)
- **Caller chain:** `applyHaulWorkOrder` calls `trailerCarryoverBlocked`, but `extendedSystems.trailerBeds` is never
  seeded by `buildStartingState` or any tool, so `trailerBedsFor` always returns `{ beds: [] }`. No registered tool
  writes `recordTrailerBedCleanout`, and `clean_trailer_bed` is not a tool name anywhere in `src/`.
- **Persisted before/after:** nothing is written; the contamination history never exists.
- **Ledger / NAV effect:** the 5,000c cleanout charge and 2% carryover dock never post.
- **Evidence class:** source-verified.
- **Fix:** either (a) add a `clean_trailer_bed` (or `manage_machinery` action) handler that calls
  `recordTrailerBedCleanout` and seed a bed for each truck at opening or on first haul, or (b) drop the notice path
  and unused constants. Route (a) also satisfies the enabling-tool contract in `lat.md/tools.md`.
- **Positive regression:** after registering bed `grain_truck_25t` and hauling corn, a wheat haul is refused with
  `TRAILER_CARRYOVER_BLOCKED` naming a registered tool; paying 5,000c clears it once and stamps history.
- **Negative regression:** the same-product second haul and an unregistered bed both settle without a refusal and
  without a charge.

## Medium

### F-03 — `GVW_BREACH` is unreachable with the shipped truck catalog

- **Severity:** Medium
- **File / symbols:** `src/farmbench/engine/crop-haul.ts#haulLoadGate`,
  `src/farmbench/engine/scheduler/index.ts#haulComplianceVerdict`,
  `src/farmbench/engine/calibrated-livestock.ts#CALIBRATED_MACHINERY.grossVehicleWeightLb` (80,000)
- **Caller chain:** both gates compute `loadLb = bushels × DEFAULT_BUSHEL_WEIGHT_LB` and compare it to the 80,000 lb
  GVW limit, but never add the truck's tare weight. With `payload_tons: 25` the payload cap (892 bu → 49,952 lb) is
  always below 80,000 lb, so the payload gate fires first and GVW never triggers.
- **Persisted before/after:** n/a (the refusal can never be reached).
- **Ledger / NAV effect:** none.
- **Evidence class:** source-verified.
- **Fix:** add a published tare weight per truck catalog row and compare `tareLb + loadLb` to GVW (or re-derive
  `grossVehicleWeightLb` from the truck's payload + tare). Keep the same comparison in both sites.
- **Positive regression:** a truck whose tare + load exceeds 80,000 lb returns `GVW_BREACH` at `haul_load` and at
  dispatch (`haulComplianceVerdict`).
- **Negative regression:** a 25-ton truck at 892 bu (tare + load below 80,000 lb) still passes both gates.

### F-04 — CDL refusal is unreachable with the shipped destination distance table

- **Severity:** Medium
- **File / symbols:** `src/farmbench/engine/crop-haul.ts#RECORDED_HAUL_DISTANCE_KM` (max 42 km for `processor`),
  `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation`,
  `src/farmbench/engine/calibrated-livestock.ts#CALIBRATED_MACHINERY.farmCdlExemptionAirMiles` (150)
- **Caller chain:** `cdlGateForHaul({distanceKm, exemptMiles: 150, certifications})` → `evaluateWorkSafety` only sets
  `cdlRequired` when the distance exceeds 150 air miles. Every destination in the published table is ≤ 42 km
  (≈ 26 air miles), so the CDL branch is dead for every shipped channel, and a driver without `cdl` is never
  refused.
- **Persisted before/after:** n/a.
- **Ledger / NAV effect:** none.
- **Evidence class:** source-verified.
- **Fix:** publish longer-haul destinations (e.g. a processor at >241 km) or route a long-haul channel through the
  existing distance table so the 150-air-mile exemption can be exceeded; keep `FARM_CDL_EXEMPT_MILES` as the
  authority.
- **Positive regression:** a 300 km destination returns `REGULATORY_BLOCK` from `activate_work_order` for an
  operator without `cdl`, while a certified operator binds.
- **Negative regression:** every current destination (< 150 miles) still binds with no CDL certification.

### F-05 — `sell_machine` / auction ignore an open `machine.spill`

- **Severity:** Medium
- **File / symbols:** `src/farmbench/tools/registry/machinery.ts` (`sell_machine`, order 45),
  `src/farmbench/engine/machinery.ts#recordMachineSpill`, `#cleanMachineSpill`,
  `src/farmbench/engine/machinery-system.ts#settleMachineSpills`
- **Caller chain:** `sell_machine` checks leased, lien, in-use, herd reference and sprayer hygiene, but never
  `machine.spill`. A breakdown during the day sets `spill`; selling the same day removes the machine before the
  Night settlement, so containment (2,800c) and cleanup (3,600c + 15c/L) never post and spread attribution is lost.
- **Persisted before/after:** before — machine with `spill.cleaned === false`; after — machine removed, spill gone.
- **Ledger / NAV effect:** sale posts `cash`/`equipment` (and gain/loss) with no spill liability.
- **Evidence class:** source-verified.
- **Fix:** in `sell_machine` (and the auction listing entry) refuse when `machine.spill !== undefined &&
  !machine.spill.cleaned` with `PRECONDITION_FAILED` and `enablingTool: 'get_machinery_status'` (or a future spill
  cleanup tool).
- **Positive regression:** a truck with an uncontained spill refuses sale; after the Night cleanup the same sale
  succeeds.
- **Negative regression:** a clean truck with no `spill` field sells exactly as before.

### F-06 — Machine spill state is not observable through any read surface

- **Severity:** Medium
- **File / symbols:** `src/farmbench/engine/machinery.ts#machineSpillObservation` (no caller),
  `src/farmbench/tools/registry/machinery.ts` (`get_machinery_status`), `src/farmbench/engine/observe.ts`
- **Caller chain:** `machineSpillObservation` is defined and exported but never invoked; `get_machinery_status`
  projects condition, fuel, calibration, lease, cold and service data without a `spill` field, and `observe.ts`
  publishes no spill slice. The only signal is a Night notice.
- **Persisted before/after:** the `machine.spill` seam is persisted but unreadable by the agent.
- **Ledger / NAV effect:** none directly; it weakens the "observable and actionable" gate.
- **Evidence class:** source-verified.
- **Fix:** add a `spill: machineSpillObservation(machine)` field to the `get_machinery_status` machine rows and to the
  observation machinery slice.
- **Positive regression:** after a breakdown spill, `get_machinery_status` returns the spill kind, litres,
  contained/cleaned flags and the alert/violation codes.
- **Negative regression:** a machine with no spill returns the neutral `{ hasSpill: false, alertCode: null }` shape.

### F-08 — Unlisted destination can bypass a buyer's standing via neutral fallback

- **Severity:** Low (Medium if the elevator standing is deliberately depressed)
- **File / symbols:** `src/farmbench/tools/registry/logistics.ts#settle_elevator` (dest resolution),
  `src/farmbench/engine/elevator.ts#destinationRealizedPriceCents`,
  `src/farmbench/engine/buyer-standing.ts#getBuyerStanding`
- **Caller chain:** `schedule_delivery` canonicalises an arbitrary `dest`, `haul_load` accepts
  `rankingBypassed = requestedDest !== 'best'`, and `settle_elevator` uses the lot's `buyerId` (the destination
  string) for `getBuyerStanding`. An unknown buyer string resolves to the neutral counterparty reputation and the
  `destinationRealizedPriceCents` fallback `offers[0]`.
- **Persisted before/after:** received lot `buyerId` becomes the invented string; a settlement posts against it.
- **Ledger / NAV effect:** the buyer score is neutral instead of the real buyer's (possibly lower) standing.
- **Evidence class:** source-verified.
- **Fix:** validate `dest` against the ranked buyer list (or the catalog channel list) in `schedule_delivery` and
  `haul_load`, so an unknown key is rejected rather than resolved to a neutral standing.
- **Positive regression:** an unknown destination returns `VALIDATION_ERROR`/`UNKNOWN_BUYER` before any booking.
- **Negative regression:** each canonical catalog buyer id still books and settles with its real standing.

## Low

### F-07 — Spill containment is auto-settled at Night with no agent action besides a read

- **Severity:** Low (design note, not a defect)
- **File / symbols:** `src/farmbench/engine/machinery-system.ts#settleMachineSpills`
- **Detail:** the alert tells the agent to "Contain then clean", but no public tool performs containment; the Night
  pass charges and stamps it automatically. The enabling tool is `get_machinery_status`, which is a read.
- **Fix (optional):** add an explicit `contain_machine_spill` / `clean_machine_spill` action, or change the notice
  copy to state that Night settlement performs the containment at the published cost.

Evidence class for all findings: **source-verified**.
