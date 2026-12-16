# Stage 4 - Production

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `plant_field`, `fertilise_field`, `get_malting_n_guidance`, `spray_field`, `manage_sprayer` registered |
| Reachable | Pass - seed delivered, machine/operator, contract id |
| Executed | Pass (source) - planting order binds or queues |
| Effective | Pass (source) - protein responds to N; label and hygiene gates apply |
| Observable/recoverable | Pass - activation hint, label reasons, `manage_sprayer register` |
| Settled/durable | Pass (source) |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Barley protein is N-responsive (9.5 + (N-60)*0.022, clamped 7-16%) | `src/farmbench/engine/crop-nutrients.ts#barleyProteinPctFromNitrogen` | SV |
| Malting acceptance band is 9-12.5% protein | `src/farmbench/engine/crop-quality.ts#maltingBarleyQuality` | SV |
| Work-order completion settles plant/spray/fertilize | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | SV |
| Spray booking records the field's current stage | `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder` | SV |
| Spray completion writes residue/resistance | `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder` | SV |
| Seed SKU gate is enforced at activation | `src/farmbench/tools/registry-work-order-activation.ts` imports `#seedSkuGateMet` (line 76-77) | SV |

## Trace

- Tools: `plant_field` (`*`), `fertilise_field` (M/A/E), `spray_field` (M/A/E), `manage_sprayer` (M/A/E).
- Availability: delivered seed, qualified operator/machine, contract id for IP planting.
- Handler/engine mutation: stand opens with variety/maturity; soil N pools move; spray stamps residue and resistance.
- Scheduler/Night: scheduler dispatch and completion; resistance rebuilt from completed orders at Night (`fieldMoaResistance`).
- Persisted state/invariants: stand, field chemical state bounded 0..1.
- Observation: protein guidance, label readout, pest windows.
- Ledger/NAV: inputs consumed; crop-protection expense once per order.
- Rejection/recovery: wrong stage/rate blocked with specific reason; queued order revalidates.

## Notes

Caller-supplied growth stage is rejected when it disagrees with the stand (`lat.md/compliance-trade.md#Application label checks`).
