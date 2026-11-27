# Stage 2 — Capability and compatibility

**Verdict:** Partially functional. Header crop scope and header-kind checks are live at configure, order creation and activation. The "combine-only mount" rule is enforced only in catalog data, and `HEADER_SWITCH_HOURS` is never charged as operator time.

## Persona basis
Seed none executed (runtime not re-probed); `standard`; opening `standard`; 365-day horizon. Evidence: source-verified; catalog facts committed-artifact.

## Full trace

| Trace element | Source symbol / location | Evidence class |
|---|---|---|
| Public tool + exact schema | `configure_machine` (`tools/registry/machinery-configure.ts:19-424`); schema keys `headerId/header_id`, `cropId/crop_id`, `attachmentId`, `machineId`, `operation`, `implementWeightKg`, options (`tools/input-schema-fallbacks.json#configure_machine`) | source-verified |
| Registration / availability | domain `machinery`, phase `M/A/E` (`machinery-configure.ts:22-25`); single registry entry asserted unique (`tools/registry.ts:432-441`); aliases `machine_id→machineId`, `crop_id→cropId` (`tools/registry-types.ts#TOOL_ARG_ALIASES:206-217`) | source-verified |
| Handler | header catalog lookup + kind check (`machinery-configure.ts:90-119`); crop scope preview (`:120-138`); `checkMachineConfigure` call (`:143-160`); stamp `headerId` (`:315-334`); switch reported (`:416-420`) | source-verified |
| Engine mutation | `engine/machinery.ts#checkMachineConfigure` (`:463-524`): switch hours `= (attachChanged?0.5:0)+(headerChanged?HEADER_SWITCH_HOURS:0)` (`:514-516`); `#headerCoversCrop` (`:527-532`) = `cropScope.includes(cropId)`; `HEADER_SWITCH_HOURS=1` (`:433`), `SWITCH_TRAVEL_KMH=8` (`:436`) | source-verified |
| Scheduler / Night caller | `machineCapabilityVerdict` crop-scope gate at activation (`tools/registry-work-order-activation.ts:803-850`) and auto-dispatch (`engine/scheduler/machine-capability.ts:142-218`, called at `engine/scheduler/index.ts:703,994`) | source-verified |
| Persisted state + invariants | `machine.headerId` / `machine.configure.headerId` stamped (`machinery-configure.ts:315-334`); header catalog `mount:'combine'` enforced only at load (`catalog/equipment.ts:201-204`); invariants check unique machine IDs (`engine/state/invariants.ts:795`) | source-verified |
| Observation / alert | `get_machinery_status` exposes `headerId` (`tools/registry/machinery.ts:290`); mismatch rejection carries `detail` + `mismatchLossPct` (`machine-capability.ts:187-199`) | source-verified |
| Ledger / NAV settlement | Factory-option price posts once (`machinery-configure.ts:337-359`); NAV machinery bucket sums resale (`engine/scoring.ts:461-462`) | source-verified |

## Evidence matrix

| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Configure accepts a combine + this header | `checkMachineConfigure` returns ok for header change (`machinery.ts:463-524`); handler stamps `headerId` (`machinery-configure.ts:315-334`) | source-verified | Executed | PASS |
| `headerCoversCrop` true for the six small grains, false for corn/corn_early/sorghum/sunflower | `machinery.ts#headerCoversCrop:527-532`; catalog scope `equipment.json:676-683` vs corn scope `:710` | committed-artifact + source-verified | Effective | PASS |
| Wrong header not silently corrected by dispatcher | `headerCompatibilityForCrop` decision (`engine/application-constraints.ts:1075-1094`); hard `IMPLEMENT_INCOMPATIBLE` at order creation (`registry-work-order-harvest.ts:123-139`) and activation (`machine-capability.ts:169-200`) | source-verified | Effective | PASS |
| `HEADER_SWITCH_HOURS` charges ~1 hour of real operator time | `machinery.ts:433,514-516`; only consumer of `switchHours` is `machinery-configure.ts:416` (result data); `switchKm` added to order distance at `:383-388`; no engine/labour consumer (`grep` confirms no other `switchHours` reference) | source-verified | Effective / Settled | **FAIL (F-02)** — switch time is reported, not consumed; with no bound order the result is `plannedOnly:true` and no cost accrues. |
| Header on a non-combine rejected at configure/work-order | `configure_machine` checks header `kind==='header'` (`:104-118`) but never the power unit `kind`/`mount`; `checkMachineConfigure` has no combine predicate (`machinery.ts:463-524`); activation likewise (`registry-work-order-activation.ts:803-883`); catalog-only guard `catalog/equipment.ts:201-204` | source-verified | Reachable / Effective | **FAIL (F-04)** |
| 8 kph rating and 6.1 m width reach capacity math | header `working_width_m=6.1`, `working_speed_kph=null` (`equipment.json:665-666`); no engine consumer of `working_width_m` (`grep` in `engine/` empty); work-order plan uses caller args default 6 m / 6 kph (`registry-work-orders.ts:316-319`); harvest speed bound 2–12 kph (`registry-work-order-harvest.ts:183-201`) | source-verified | Effective | **FAIL (F-03)** |

## Gate summary
Exposed PASS · Reachable PARTIAL (F-04) · Executed PASS · Effective PARTIAL (F-02/F-03/F-04) · Observable PASS · Settled PARTIAL (F-02) · Repeatable PARTIAL.

## Findings
F-02 (High), F-03 (High), F-04 (High). See `findings-and-fixes.md`.
