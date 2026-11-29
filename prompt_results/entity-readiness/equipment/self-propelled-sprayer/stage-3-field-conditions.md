# Stage 3 — Field conditions — Self-propelled sprayer

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
| --- | --- |
| source-verified: `wearPoints = min(5, hours × wearFactor × 0.1 × weatherMultiplier)` | `machinery.ts#applyMachineWear:232-245` |
| source-verified: mud ≥0.85 → 2.5; frozen <2 °C → 1.6; forced → 1.5; high wind drift | `machinery.ts:132-170`; weather spray gates |
| source-verified: cold-season wearFactor 2 / warm 0.5 | `machinery.ts` wearFactor inputs |
| source-verified: `GROUNDED_CONDITION = 40` stops work | `machinery.ts:509,578,286` |
| source-verified: `machineFuelBurnL` debits 12 L/h against 400 L tank | `machinery.ts#machineFuelBurnL:1280`; `equipment.json:177,192` |

## Full implementation trace

**Public tool/action.** Work-order tools; observation exposes trafficability and wind.

**Registration/availability.** Trafficability/wind gates handler-side and state-derived.

**Handler → engine mutation.** `applyMachineWear` writes condition; `machineWorkRateFactor` returns 0 below 40; `machineGrounded` refuses bind; wind can block a spray pass.

**Scheduler/Night.** A machine crossing 40 mid-order pauses with `MACHINE_GROUNDED`; dry tank pauses before wear/hours.

**Persisted state/invariants.** Condition, tank, engine hours; invariant bounds.

**Observation/alert.** `get_machinery_status`, trafficability/wind alerts, pause reasons.

**Ledger/NAV/settlement.** Wear changes condition → resale/NAV basis; no cash effect.

## Conclusion

Best/worst field conditions and wind feed real wear and spray gating. Evidence class: **source-verified**; no dispatcher probe.
