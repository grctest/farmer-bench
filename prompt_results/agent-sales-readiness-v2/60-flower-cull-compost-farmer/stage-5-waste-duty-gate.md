# Stage 5 — Waste duty gate

## Scope

Does the waste system levy a real cost or standing hit when cull flowers are left
unmanaged, and is `WasteDutyKind` extended for a flower-cull duty or is the route only an
advisory notice?

## Status

**Dead/missing — advisory-only.** Unmanaged cull flowers produce one `FLOWER_EXPIRED`
notice and no cash or standing change. `WasteDutyKind` has no flower-cull duty.

## Probe

- Seed: `--seed 1`.
- Commands:
  - `bun /tmp/flower_audit_probe.ts` (scenarios `one_night_without_cull`,
    `one_night_with_cull`)
  - `bun prompt_results/agent-sales-readiness-v2/60-flower-cull-compost-farmer/probes/flower-probe2.ts`
    (scenario `night_flower_duty_diff`)
  - `bun prompt_results/agent-sales-readiness-v2/60-flower-cull-compost-farmer/probes/flower-probe3.ts`
    (scenario `collect_waste_flower_duty`)
- Observed (seed 1):
  - Night without cull: cash `10,000,000 → 9,859,347` (`-140,653`), notices include
    `CHAIN_WINDOW_OPEN`, `HERD_ATTRITION`, `MACHINE_LAID_UP`, `WELLBEING_STATUS`.
  - Night with a 100-bunch `cull` lot: same cash delta (`-140,653`), `wasteState: null`,
    cull lot survives; only new notice is `FLOWER_EXPIRED` (id
    `NOTICE-FLOWER-EXPIRY-PROBE-N`) with `enablingTool: "sell_direct"` and message
    "grade cull; sell with sell_direct or hold with manage_storage".
  - `collect_waste { duty: "flower_cull" }` → `VALIDATION_ERROR`, `field: "duty"`,
    `allowed: [container_return, chemical_disposal, spill_cleanup, used_oil,
    tyres_batteries, plastic_twine, dead_stock, manure_storage, dust_control,
    well_decommission, noxious_weeds]`.
  - `get_waste_status` / `collect_waste` never see a flower duty because none exists.

## Source symbols inspected

- `src/farmbench/engine/waste-system.ts#WasteDutyKind` (75),
  `#WASTE_DUTY_KINDS` (89), `#wasteDutyCostCents` (176), `#chargeWasteDuty` (190),
  `#expiredProductApplied` (408), `#wasteStandingHit` (469),
  `#advanceWasteNightTick` (487)
- `src/farmbench/engine/finance/lending-night.ts` (night call site, line 237)
- `src/farmbench/tools/registry/operations.ts#collect_waste` (231),
  `#contain_spill` (456)
- `src/farmbench/engine/flower-enterprise.ts#advanceFlowerEnterpriseNight` (1001),
  `FLOWER_EXPIRED` notice with `enablingTool: 'sell_direct'`
- `src/farmbench/engine/flower-enterprise.ts#disposeFlowerLot` (695) — the only
  priced disposal (25 c/bunch) and not a waste duty

## What works

- The waste system can charge real cash through `chargeWasteDuty` / `collect_waste` and
  does depart standing via `wasteStandingHit` for the eleven generic duties.
- `advanceFlowerEnterpriseNight` is live and emits once-keyed flower notices.

## What is broken / missing

- No `flower_cull` / `flower_disposal` `WasteDutyKind`, no cost, no standing hit.
- Unmanaged cull flowers incur zero cash and zero standing; the only signal is an
  advisory notice whose `enablingTool` (`sell_direct`) does not work for a cull stamp (F1, F3).
- The compliance "expired product applied" path (`expiredProductApplied`) has no flower
  branch.

## Fix

Add `flower_cull` to `WasteDutyKind`, `WASTE_DUTY_KINDS`, `DUTY_COST_CENTS` and
`WASTE_DUTY_REGULATIONS`; charge it on Night when a cull/expired flower lot is left
unmanaged; apply a `wasteStandingHit`. Point the expiry notice at the new disposal/compost
tool.
