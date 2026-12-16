# Stage 2 - Cold-wet assessment

## What works (source-verified)

- `src/farmbench/engine/livestock-ration.ts#assessColdWetNewborn({shelterKind, beddingDry, tMinC, precipMm, newborn})`
  converts the four drivers into an exposure 0..1:
  shelter factor (barn 0, shelter 0.25, windbreak 0.55, open 1) x wet bedding
  (dry 0.4, wet 1) x cold factor (>=10 C 0, >=0 C 0.4, >=-10 C 0.7, else 1) x
  rain factor (0 mm 0.3, <5 mm 0.6, else 1). Under 0.1 it returns `SHELTER_OK`;
  otherwise `COLD_WET_RISK` with a health penalty, an output multiplier and a
  newborn loss share capped at 0.3.
- It is called from the live husbandry/Night pass (`livestock-husbandry.ts`
  line 561) and applied to health, gain, yield and newborn head loss, and from
  the newborn alert (`observe-alerts.ts` line ~1780), the observation
  (`observe-views.ts` 4205) and the foundation read (`foundation.ts` 625).
- Dry bedding plus a barn beats open plus wet at the same temperature - the
  intended differentiation.

## Gaps for an agent

- Alert and settlement pass different `beddingDry` values (stage 3), so the agent can be warned and the herd judged differently.
- The loss share applies to `newbornHeadFor(herd)`, an aggregate count, not to tracked individual neonates - per-head claims are bounded (Low).

## Verdict

**Functionally live**: wet-cold conditions are detected and drive losses.
