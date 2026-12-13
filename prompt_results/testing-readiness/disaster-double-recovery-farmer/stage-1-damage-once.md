# Stage 1 - Damage applied once

Recovery path: hail/frost/heat loss factors in agronomy and harvest, versus
insurance and aid claim handlers.

Design intent: [[lat.md/crops.md#Planting timing and weather losses]] - hail,
frost and heat reduce stand and grain through stage-specific factors;
[[lat.md/scoring.md#Failure attribution]] - loss and response stay separate.

## Source verification

- Weather loss factors are applied in the agronomy/harvest path:
  [[src/farmbench/engine/crop-kill-gates.ts]] (frost/drowning/hail gates),
  [[src/farmbench/engine/timing-curves.ts#frostKillFactor]],
  [[src/farmbench/engine/timing-curves#floweringHeatFactor]] and
  [[src/farmbench/engine/yield.ts#hailDamageFactor]] feed the stand quality and
  yield once per tick; [[src/farmbench/engine/events.ts#createEventSystem]]
  writes event state and once-keyed cash damage
  ([[src/farmbench/engine/events.ts]] fire `onceKey = fire-loss:<event id>`,
  events.ts:926-961).
- No claim handler mutates stand yield or quality:
  `report_crop_loss` only writes policy claim fields
  (registry/insurance.ts:605-686); `claim_prevented_planting` only writes
  scheduled items and funds markers (registry/insurance.ts:893-938);
  `claim_disaster_aid` only posts a receivable and a scheduled item
  (registry/disaster-aid.ts:264-315); `respond_to_incident` only records
  playbook actions (tools/registry/emergency-response.ts:53-95).
- Insurance settlement measures harvested bushels against `APH x coverage`
  (finance/insurance-night.ts:155-268) without re-running agronomic damage.

## State effect (source-derived)

Filing insurance, aid and incidents changes policies, funds, scheduled items
and receivables, never the crop stand. Damage therefore enters the yield once
through agronomy/harvest and is read, not re-applied, by every recovery path.

## Verdict

Effective. Runtime not re-probed.
