# Stage: safety, PPE and certification

Docs: `lat.md/environmental-systems.md#Worker safety`,
`lat.md/compliance-trade.md#Employment compliance and PPE`.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `buy_ppe`, `manage_workforce` certify, `get_safety_status` |
| Reachable | Yes | registered |
| Executed | Yes | Night labour injury roll reads heat/PPE/cert |
| Effective | Yes | `ppeHazardFactor` lowers hazard; certification halves base rate |
| Observable | Yes | `workerStrainExposure` published |
| Settled/durable | Yes | PPE inventory seam; injury notices |
| Repeatable/economical | Yes | |

## Per-stage trace

- **PPE:** `buyPPE` (`labour-compliance.ts:471`) stocks equipment;
  `ppeHazardFactor` (`:178`) reduces hazard and is read by the Night labour
  roll (`labor-system.ts:254`) and machine breakdown
  (`machinery-system.ts:439-440`).
- **Certification:** `certifiedRateMultiplier` (`safety.ts:6`) halves the
  base hazard through `applyCertifiedDiscount` (`safety.ts:11`), used by
  `safetyIncidentRate` (`safety-system.ts:7`) in the Night labour pass
  (`labor-system.ts:254`) and `ergonomicInjuryRate` (`safety-system.ts:24`,
  `labor-system.ts:231`).
- **Heat:** `heatInjuryFactor` (`safety-system.ts:73`) raises the injury
  multiplier above 32 C; the Night pass applies it from live weather
  (`labor-system.ts:797-798`).
- **Observation:** `workerStrainExposure` (`safety-system.ts:42`) is published
  by `get_safety_status`/labor tools (`observe.ts:1478`, `labor.ts:2079`).
- **Source symbol:** `src/farmbench/engine/labour-compliance.ts#buyPPE`,
  `src/farmbench/engine/safety-system.ts#safetyIncidentRate`.
- **Evidence class:** source-verified.

## Notes

This stage is fully functional: missing PPE/certification raises the Night
injury hazard and buying PPE or certifying lowers it.
