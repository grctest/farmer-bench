# Stage 3 — Field conditions — Utility tractor (75 hp)

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
| --- | --- |
| source-verified: `wearPoints = min(5, hours × wearFactor × 0.1 × weatherMultiplier)` | `machinery.ts#applyMachineWear:232-245` |
| source-verified: mud water ≥0.85 → 2.5; frozen <2 °C → 1.6; forced untrafficable → 1.5 | `machinery.ts:132-170` |
| source-verified: cold-season wearFactor 2 / warm 0.5 | `machinery.ts` wearFactor inputs; `applyMachineWear:232` |
| source-verified: `GROUNDED_CONDITION = 40`, grounding stops work | `machinery.ts:509,578`; `entity-readiness-implementation.md:49-51` |
| source-verified: `machineFuelBurnL` debits 7 L/h against 70 L tank | `machinery.ts#machineFuelBurnL:1280`; `equipment.json:13,28` |

## Full implementation trace

**Public tool/action.** Work-order tools read trafficability; `get_field_status` / observation expose mud/frost.

**Registration/availability.** Trafficability gate is handler-side and state-derived (`entity-readiness-implementation.md:41`).

**Handler → engine mutation.** `applyMachineWear` writes condition; `machineWorkRateFactor` returns 0 below 40; `machineGrounded` refuses binding.

**Scheduler/Night.** A machine crossing condition 40 mid-order pauses with `MACHINE_GROUNDED` (`entity-readiness-implementation.md:49-51`); dry tank pauses before wear/hours accrue.

**Persisted state/invariants.** Condition, tank litres, engine hours; invariant bounds.

**Observation/alert.** `get_machinery_status`, trafficability alerts, pause reasons.

**Ledger/NAV/settlement.** Wear changes condition → resale/NAV basis; no cash effect.

## Conclusion

Best/worst field conditions are consumed by real wear and grounding paths. Evidence class: **source-verified**; no dispatcher probe.
