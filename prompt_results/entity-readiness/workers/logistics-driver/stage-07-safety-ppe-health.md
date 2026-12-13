# Stage 7 - Safety, PPE and health

Stage verdict: **Partially functional**.

Injury, PPE and fatigue are real, and the weight limits are enforced as gates rather than displays.
The gates are numerically wrong for crops whose test weight is not 56 lb/bu.

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| Injury | `rollInjury` (labor-system.ts:269-330) for >= 6/8 h days; [[src/farmbench/engine/labor.ts#workerAvailable]] removes injured drivers (470-484); recovery each Night (712-731). |
| PPE | `ppeHazardFactor` gate on machine operations at activation (registry-work-order-activation.ts:491-520). |
| Weight gates | `haulLoadGate` at booking (crop-haul.ts:391-460), activation axle check (registry-work-order-activation.ts:580-610), and `haulComplianceVerdict` (scheduler/index.ts:441-543). |
| Specific codes | `PAYLOAD_EXCEEDED`, `GVW_BREACH`, `AXLE_FROST_LIMIT`/`SPRING_FROST_AXLE_LIMIT` - no crash, no freight minted (freight posts after activation). |
| Bushel weight | `DEFAULT_BUSHEL_WEIGHT_LB = 56` (elevator.ts:40) used by all three gates (scheduler/index.ts:461; crop-haul.ts:423); per-crop `BUSHEL_WEIGHT_POUNDS` exists (core/units.ts:29-45) but is not read by them. |

## Findings

- **LOG-01 (Medium)** - a soybean or wheat load is 60 lb/bu in fact but is weighed at 56, so a load
  that passes the 15,000 lb frost-axle check can really be ~16,000 lb/axle (7% over) and can exceed
  the 25-ton payload by ~7%. Conversely oats (32) and barley (48) are over-weighted and refused
  early.
- **LOG-05 (Low)** - the GVW check treats the payload as the gross vehicle weight (no tare), and
  the activation axle check uses `min(bushels, truckCapacityBu())` rather than the actual bushels.
