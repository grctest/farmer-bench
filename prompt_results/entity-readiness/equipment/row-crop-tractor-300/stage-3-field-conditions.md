# Stage 3 — Field conditions — Row-crop tractor (300 hp)

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
| --- | --- |
| source-verified: `wearPoints = min(5, hours × wearFactor × 0.1 × weatherMultiplier)` | `machinery.ts#applyMachineWear:232-245` |
| source-verified: mud ≥0.85 → 2.5; frozen <2 °C → 1.6; forced → 1.5 | `machinery.ts:132-170` |
| source-verified: cold-season wearFactor 2 / warm 0.5 | `machinery.ts` wearFactor inputs |
| source-verified: `GROUNDED_CONDITION = 40` stops work | `machinery.ts:509,578,286` |
| source-verified: `machineFuelBurnL` debits 26 L/h against 500 L tank | `machinery.ts#machineFuelBurnL:1280`; `equipment.json:67,82` |

## Full implementation trace

**Public tool/action.** Work-order tools; observation exposes trafficability.

**Registration/availability.** Trafficability gate handler-side and state-derived.

**Handler → engine mutation.** `applyMachineWear` writes condition; `machineWorkRateFactor` returns 0 below 40; `machineGrounded` refuses bind.

**Scheduler/Night.** A machine crossing 40 mid-order pauses with `MACHINE_GROUNDED`; dry tank pauses before wear/hours.

**Persisted state/invariants.** Condition, tank, engine hours; invariant bounds.

**Observation/alert.** `get_machinery_status`, trafficability alerts, pause reasons.

**Ledger/NAV/settlement.** Wear changes condition → resale/NAV basis; no cash effect.

## Conclusion

Best/worst field conditions feed real wear and grounding; 26 L/h burn is consumptive. Evidence class: **source-verified**; no dispatcher probe.
