# Stage 4 — Event registration

Do extremes register as damaging events through `createEventSystem`
fire/breakdown structure paths?

## Verdict: Partially functional

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `createEventSystem` (`src/farmbench/engine/events.ts`) |
| Reachable | Yes | Tick system |
| Executed | Yes | On triggered events |
| Effective | Partial | Fire writes condition; metadata incomplete |
| Observable | Partial | Fire structure hit is not stamped as storm damage |
| Settled | Yes | `applyStructureConditionWrite` (`events.ts:1049`) |
| Repeatable | Yes | Seeded |

## Per-stage trace

- `STRUCTURE_DAMAGE_EVENT_IDS` = fire, hail, derecho, blizzard, winter_storm
  (`infrastructure-assets.ts:112-119`).
- Weather damage applies to all structures and to infrastructure assets
  (`events.ts:1174-1195`).
- Flood is a separate night path with protection and cold-store factors
  (`infrastructure-assets.ts:1700-1787`).
- Fire damages one structure chosen by `clock.day % candidates.length` with a
  flat 25 points, written canonically (`events.ts:982-994`, `1046-1053`).
- Incidents are opened for fire/hail/wind/flood/etc (`events.ts:1096-1137`).

## What works

Events are real and reach structures; fire uses the canonical condition write.

## What is broken/missing

The fire structure path does not stamp `stormDamagePct` / `lastStormDamageDay` /
`cause`, so the loss is invisible to storm-damage observation and repair
prompts (M2).
