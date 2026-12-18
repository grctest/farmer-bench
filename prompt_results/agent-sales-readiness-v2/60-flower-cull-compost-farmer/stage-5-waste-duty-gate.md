# Stage 5 - Waste duty gate

- **Lens:** does the waste system levy a real cost or standing hit when cull flowers are left unmanaged, and is `WasteDutyKind` extended for a flower-cull duty - or is the route only an advisory notice?
- **Fixed seed:** `--seed 1`
- **Probe commands:** `cd /workspace/farmer-bench && bun prompt_results/agent-sales-readiness-v2/60-flower-cull-compost-farmer/probes/flower-probe2.ts` (scenario `night_flower_duty_diff`) and `.../probes/flower-probe3.ts` (scenario `collect_waste_flower_duty`)
- **Observed ledger delta (seed 1):** one Night with a cull flower lot in inventory has exactly the same cash delta as the same Night without it (`-140,593` both). The only difference is one extra notice, `FLOWER_EXPIRED`. `collect_waste{collected:true, duty:'flower_cull'}` -> `OK`, `cash -4,000` (the `container_return` duty), not a flower duty.
- **Verdict:** `dead/missing` - no flower-cull waste duty exists, and even the generic standing hit is notice-only.

## Intent in the docs

`lat.md/environmental-systems.md#Waste handling` says a missed pickup, uncontained spill or overdue regulator notice carries an `enablingTool`, and the Night sweep derives the due day from persisted state. `lat.md/compliance-trade.md#Food safety` says refusal is shared and the only clean path is a posted disposal. The prompt lens expects unmarketable flowers to route to a waste duty when not composted. There is no doc sentence promising a flower-specific `WasteDutyKind`; the nearest owner is the generic waste table.

## What the code does

- `src/farmbench/engine/waste-system.ts#WasteDutyKind` (line 75) and `#WASTE_DUTY_KINDS` (line 89) publish eleven duties: `container_return`, `chemical_disposal`, `spill_cleanup`, `used_oil`, `tyres_batteries`, `plastic_twine`, `dead_stock`, `manure_storage`, `dust_control`, `well_decommission`, `noxious_weeds`. None is flower or ornamental.
- `#chargeWasteDuty` (line 190) posts `utilities` debit / `cash` credit by kind and optional once key.
- `#advanceWasteNightTick` (line 487) runs the inspection block (lines 679-755) only when `missedDuties.length > 0`; the only sources are an uncontained spill and overdue dead stock. It samples `WASTE_DUTY_KINDS`, so no flower lot can ever enter the sample.
- `#wasteStandingHit` (line 469) is computed inside `wasteInspectionOutcome` (line 1105) and printed in the `WASTE_INSPECTION` notice, but no standing authority is ever written with it (no caller outside the notice/automation text).
- `src/farmbench/tools/registry/operations.ts#collect_waste` (order 58) always charges `container_return` and never reads a duty argument.
- `#expiredProductApplied` (line 408) is a pure predicate with no live caller (only the public barrels re-export it).

## Probe evidence

| Scenario | Setup | Result |
|---|---|---|
| `night_flower_duty_diff` | one day with vs without a cull lot | cash delta equal (`-140,593`), notices differ only by `FLOWER_EXPIRED`, cull lot survives |
| `collect_waste_flower_duty` | `collect_waste{collected:true, duty:'flower_cull'}` | `OK`, cash `-4,000`, `dutyCostCents: 4000` (container_return) - the flower duty name is silently ignored |

## What works

- The generic duty mechanism does post real cash (`chargeWasteDuty` -> `utilities`/`cash`) and is once-keyed where the Night sweep uses it.
- A missed pickup / uncontained spill / overdue notice raises a bounded notice with an enabling tool.
- An expired flower lot does raise `FLOWER_EXPIRED` with `enablingTool: sell_direct`, so the agent is warned before it rots further.

## What is broken or missing

1. **No flower-cull duty kind.** `WasteDutyKind` has no member for ornamental cull, so unmanaged cull flowers have no regulatory cost or standing exposure; the only economic trace is a voluntary paid disposal (25c/bunch) or the dead cull channel.
2. **The standing hit is notice-only.** `wasteStandingHit` is never applied to neighbour/community standing or regulator reputation. Even a missed generic duty only prints "standing N" in a notice.
3. **`collect_waste` silently mischarges a named duty.** Passing `duty: 'flower_cull'` charges `container_return` (4,000c) and reports OK - a `silent default` that could make an agent believe the cull was handled.
4. **`expiredProductApplied` is a published helper with no caller**, so the "expired chemical applied" rule is not enforced anywhere.

## Fixes

- Add `'flower_cull'` to `src/farmbench/engine/waste-system.ts#WasteDutyKind`, `#WASTE_DUTY_KINDS` and `DUTY_COST_CENTS`, with a published cost band and a corresponding row in `#WASTE_DUTY_REGULATIONS`.
- In `#advanceWasteNightTick`, detect uncured/unmanaged flower lots past a vase-life or holding deadline (read `storageQuality.flowerQuality.remainingVaseLifeDays`) and charge the duty through `#chargeWasteDuty` with a once key, or raise a notice with an enabling tool when the agent has a lawful cure.
- Apply `#wasteStandingHit` to the neighbour/regulator standing record, not just the notice string.
- Make `collect_waste` reject an unknown duty argument (`VALIDATION_ERROR`) instead of ignoring it, or accept an explicit `duty` and validate it against `WASTE_DUTY_KINDS`.
- Wire or delete `#expiredProductApplied`.

## Symbols inspected

`src/farmbench/engine/waste-system.ts#WasteDutyKind` · `#WASTE_DUTY_KINDS` · `DUTY_COST_CENTS` · `#chargeWasteDuty` · `#wasteDutyCostCents` · `#wasteStandingHit` · `#expiredProductApplied` · `#wasteInspectionOutcome` · `#advanceWasteNightTick` · `#wasteNightLiabilityAccrualCents` · `#noticeFineCents` · `src/farmbench/tools/registry/operations.ts#collect_waste` · `#contain_spill` · `#get_waste_status`
