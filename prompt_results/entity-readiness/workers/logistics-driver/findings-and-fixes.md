# Findings and fixes - logistics driver

All findings are **source-verified** in the current tree.

## LG-01 - The `logistics` role is not the authority for driving; `machine_operator` is

- **Severity:** Medium
- **Evidence:** source-verified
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

## LG-02 - Haul weight compliance uses 56 lb/bu for every crop, understating soybeans

- **Severity:** Medium
- **Evidence:** source-verified
- **Where:** `src/farmbench/engine/scheduler/index.ts:452` (`grossLb = ceil(bushels * DEFAULT_BUSHEL_WEIGHT_LB)`),
  `src/farmbench/engine/crop-haul.ts:416` (`loadLb = bushels * DEFAULT_BUSHEL_WEIGHT_LB`),
  `src/farmbench/engine/elevator.ts:42-43` (comment: "Corn test weight; soybean loads use 60 lb/bu
  in the same published rule"), `:33-41` (25-ton payload).
- **Why it matters:** soybeans weigh 60 lb/bu, but both compliance gates convert at 56. A 25-short-ton
  payload is 50,000 lb = 892 bu at 56 lb but only 833 bu at 60 lb. A soybean load of ~880 bu passes
  the payload gate at 56 lb (49,280 lb) while it is really 52,800 lb, exceeding the truck payload.
  The GVW/axle checks are understated by the same ~7%, so an unsafe soybean haul is accepted.
- **Exact fix:** derive bushel weight from the hauled product (corn 56, soybeans 60, others from the
  catalog test weight) and pass it into both `haulLoadGate` and `haulComplianceVerdict`; keep the
  single shared constant as the fallback only.
- **Positive regression:** ~880 bu of soybeans is refused `PAYLOAD_EXCEEDED` (or GVW/axle) at
  60 lb/bu.
- **Negative regression:** the same bushels of corn at 56 lb/bu still pass when under the payload.

## LG-03 - Two axle-frost rejection codes for the same limit

- **Severity:** Low
- **Evidence:** source-verified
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

- **Severity:** Low
- **Evidence:** source-verified
- **Where:** `src/farmbench/tools/registry/logistics.ts:1144-1147`.
- **Why it matters:** `operatorId` falls back to `W-owner`. The hired driver is only used if the caller names them, so the driver's wage band and specialty gating are bypassed by default and the owner absorbs the hours. The role exists but is not in the default loop.
- **Exact fix:** when `operatorId` is omitted, auto-select an available qualified driver before falling back to the owner, and echo the chosen id in `data`.
- **Positive regression:** with an idle qualified driver, an unnamed-operator haul binds that driver (and the logistics band prices the hours).
- **Negative regression:** with no qualified driver, the haul still falls back to the owner and does not silently bind an unqualified hand.
