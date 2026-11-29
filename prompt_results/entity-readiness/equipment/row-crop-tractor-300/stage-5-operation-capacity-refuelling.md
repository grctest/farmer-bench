# Stage 5 — Operation, capacity and refuelling — Row-crop tractor (300 hp)

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
| --- | --- |
| source-verified: 26 L/h burn, 500 L tank, 2,000 L yard tank, 5 L reserve | `equipment.json:67,82`; `machinery.ts#machineFuelBurnL:1280`; `machinery-logistics.ts:484` |
| source-verified: 120¢/L + 15¢/L, 2%/5% bulk, +20¢ elevator | `fuel-pricing.ts:4,10,12,15,31`; `machinery.ts#dieselQuoteCentsPerL:1152` |
| source-verified: mid-job fuel outage gates work with refuel path | `entity-readiness-implementation.md:49-51` |
| source-verified: integer litres/cents, no caller price | `machinery.ts:1152`; `machinery-logistics.ts:519` |

## Full implementation trace

**Public tool/action.** `refuel` (`machinery-logistics.ts:484`), work-order activation.

**Registration/availability.** Refuel provider-visible; field work gated on a fuelled, serviceable machine.

**Handler → engine mutation.** `dieselQuoteCentsPerL` prices from catalog/state; tank debited, yard stock consumed; dry tank pauses the order before wear/hours.

**Scheduler/Night.** Dry-tank pause emits an actionable refuel notice; no hours/condition mint.

**Persisted state/invariants.** Tank litres, yard stock, ledger post persist.

**Observation/alert.** `get_machinery_status` shows tank/fuel; low-reserve alerts.

**Ledger/NAV/settlement.** Balanced fuel posting; cash recomputed once.

## Conclusion

Fuel capacity, pricing and outage gating are live and integer; 26 L/h and 500 L set the tank radius. F-EQ-01 (Low) is citation drift only. Evidence class: **source-verified**; no dispatcher probe.
