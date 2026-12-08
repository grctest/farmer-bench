# Findings and fixes - logistics driver

All findings are **source-verified** in the current tree.

## LG-01 - The `logistics` role is not the authority for driving; `machine_operator` is

- **Severity:** Medium (confirmed)
- **Evidence:** source-verified
- **Re-verified:** `src/farmbench/engine/scheduler/index.ts:241-262` still maps `haul` and
  `transport_machine` to `machine_operator`, and `:344-358` refuses any other specialty; the role
  string is never read for hauling (enhancement pass).
- **Where:** `src/farmbench/engine/scheduler/index.ts:249` (`haul: 'machine_operator'`,
  `transport_machine: 'machine_operator'`), `:330-358` (specialty refusal),
  `src/farmbench/engine/labour-management.ts:139-145` (`ROLE_WAGE_BAND`).
- **Why it matters:** hiring a `logistics` worker selects a wage band and a label, but the driver
  gate never reads the role. A `logistics` hand with no `machine_operator` specialty is refused a
  haul (`operatorQualifiedForOperation` returns false), while any `machine_operator` hand can drive
  regardless of role. The advertised driver role is therefore economically and operationally
  nominal, and an agent that hires one and expects it to haul is blocked.
- **Exact fix:** give driving its own published specialty (e.g. `driver`, `minSkill 0.5`) and map
  `haul`/`transport_machine` to it, or in `operatorQualifiedForOperation` accept
  `worker.role === 'logistics'` for those two operations in addition to `machine_operator`. Keep
  the `HAUL_MIN_SKILL` and CDL gates unchanged.
- **Positive regression:** hire `role=logistics`, assign no other specialty, name the driver on a
  legal haul -> activation succeeds (subject to CDL/exemption/weight).
- **Negative regression:** a non-driver hand with no haul specialty must still be refused with
  `OPERATOR_NOT_QUALIFIED`/`REGULATORY_BLOCK` and an enabling tool.

## LG-02 (Medium, scope corrected) - Haul weight compliance uses 56 lb/bu for every crop, understating soybeans

- **Severity:** Medium
- **Evidence:** source-verified
- **Where:** `src/farmbench/engine/scheduler/index.ts:452` (`grossLb = ceil(bushels * DEFAULT_BUSHEL_WEIGHT_LB)`),
  `src/farmbench/engine/crop-haul.ts:407,416` (`payloadBu` and `loadLb` from `DEFAULT_BUSHEL_WEIGHT_LB`),
  `src/farmbench/tools/registry-work-order-activation.ts:590,594` (activation axle pre-check and
  max-bushel hint), `src/farmbench/engine/elevator.ts:42-43` (comment: "Corn test weight; soybean
  loads use 60 lb/bu in the same published rule"), `:33-41` (25-ton payload).
- **Why it matters:** soybeans weigh 60 lb/bu, but every compliance gate converts at 56. A 25-short-ton
  payload is 50,000 lb = 892 bu at 56 lb but only 833 bu at 60 lb. A soybean load of ~880 bu passes
  the payload gate at 56 lb (49,280 lb) while it is really 52,800 lb, exceeding the truck payload.
  The GVW/axle checks are understated by the same ~7%, so an unsafe soybean haul is accepted.
- **Scope correction (enhancement pass):** the original named two gates. The same 56 lb/bu
  conversion also drives the activation axle pre-check and its `maxBu` recovery hint
  (`registry-work-order-activation.ts:590,594`) and the haul weight shown in observation
  (`observe-views.ts:3006`). A fix applied only to `scheduler/index.ts` and `crop-haul.ts` would
  leave activation and the agent-visible estimate disagreeing with the corrected gates.
- **Exact fix:** derive bushel weight from the hauled product (corn 56, soybeans 60, others from the
  catalog test weight) and pass it into both `haulLoadGate` and `haulComplianceVerdict`; keep the
  single shared constant as the fallback only.
- **Improved fix (enhancement pass):** thread the same per-product test weight through
  `registry-work-order-activation.ts:584-610` (axle pre-check and `maxBu` hint) and
  `observe-views.ts:3006` (displayed haul weight), or expose one `bushelWeightLbFor(productId)`
  authority that all four call sites consume. Regression scenario: for soybeans the load gate,
  activation gate and observation must all report the same 60 lb/bu gross weight.
- **Positive regression:** ~880 bu of soybeans is refused `PAYLOAD_EXCEEDED` (or GVW/axle) at
  60 lb/bu.
- **Negative regression:** the same bushels of corn at 56 lb/bu still pass when under the payload.

## LG-03 - Two axle-frost rejection codes for the same limit

- **Severity:** Low (confirmed)
- **Evidence:** source-verified
- **Re-verified:** `AXLE_FROST_LIMIT` at `scheduler/index.ts:471` and `SPRING_FROST_AXLE_LIMIT` at
  `crop-haul.ts:436`; the shared union `HaulComplianceCode` still omits the crop-haul code
  (`scheduler/index.ts:398-402`) (enhancement pass).
- **Where:** `src/farmbench/engine/scheduler/index.ts:471` (`AXLE_FROST_LIMIT`) versus
  `src/farmbench/engine/crop-haul.ts:436` (`SPRING_FROST_AXLE_LIMIT`).
- **Why it matters:** the same Feb-Apr 15,000 lb axle rule reports different codes depending on
  whether the refusal comes from `haul_load` or from activation/dispatch. An agent matching on one
  code misses the other and cannot write a single recovery rule.
- **Exact fix:** define one shared `HaulComplianceCode` union (the scheduler already exports one at
  `scheduler/index.ts:397-402`) and have `crop-haul.ts` return the shared code.
- **Positive regression:** both entry points return the same axle code for the same overload.
- **Negative regression:** no path returns a second, synonymous axle code.

## LG-04 - `haul_load` defaults the operator to the owner even when a logistics driver is on payroll

- **Severity:** Low (confirmed)
- **Evidence:** source-verified
- **Re-verified:** `src/farmbench/tools/registry/logistics.ts:1144-1146` still falls back to
  `'W-owner'` when no operator is named; the owner is exempt from specialty gates
  (`scheduler/index.ts:285-301`), so the driver is bypassed by default (enhancement pass).
- **Where:** `src/farmbench/tools/registry/logistics.ts:1144-1147`.
- **Why it matters:** `operatorId` falls back to `W-owner`. The hired driver is only used if the caller names them, so the driver's wage band and specialty gating are bypassed by default and the owner absorbs the hours. The role exists but is not in the default loop.
- **Exact fix:** when `operatorId` is omitted, auto-select an available qualified driver before falling back to the owner, and echo the chosen id in `data`.
- **Positive regression:** with an idle qualified driver, an unnamed-operator haul binds that driver (and the logistics band prices the hours).
- **Negative regression:** with no qualified driver, the haul still falls back to the owner and does not silently bind an unqualified hand.

## Enhancement pass summary

- LG-01 - **confirmed** (Medium). `scheduler/index.ts:241-262`, `:344-358`.
- LG-02 - **corrected** (Medium, scope): the 56 lb/bu conversion also governs
  `registry-work-order-activation.ts:590,594` and `observe-views.ts:3006`, not only the two cited
  gates.
- LG-03 - **confirmed** (Low). `scheduler/index.ts:471`, `crop-haul.ts:436`.
- LG-04 - **confirmed** (Low). `logistics.ts:1144-1146`.
- No finding was invalidated and no new defect was established in this area. No runtime probe was
  performed; all dispositions are source-verified.
- Fix collision checked: LG-01's proposal to introduce a `driver` specialty would change
  `SPECIALTY_FOR_OPERATION.haul`, which `machine-operator-specialty` relies on; both reports should
  share one decision. LG-02's per-product bushel weight is a shared constant change; no other
  report proposes a conflicting value.
