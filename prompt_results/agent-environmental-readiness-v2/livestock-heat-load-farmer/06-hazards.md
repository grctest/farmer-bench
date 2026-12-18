# Stage 6 - Hazards

## What works (source-verified)

- Thermal bands add health penalty and mortality for heat and cold, and a
  humidity load on the same 32 C band (`livestock-ration.ts:1121-1167`,
  `livestock-tick.ts:228-281`). Shelter mitigation reduces both
  (`livestock-ration.ts:1076-1105`).
- Condition drifts with thermal stress: `stressLoad` feeds
  `conditionDrift`, which subtracts for thermal load and applies a health
  delta (`livestock-tick.ts:1643-1648`, `livestock-reserves.ts:136-188`).
- Heat danger is flagged on the herd read and in `HerdDetailView`
  (`observe-views.ts:4153-4176`, `4042-4078`), and worker heat hazard is live
  (`safety-system.ts:70-76`, `labor-system.ts:825`).
- `HERD_ATTRITION` notices quantify heat loss alongside predation and
  parasites (`livestock-tick.ts:950-963`).

## Gaps for an agent

- Heat does not suppress the tick's health recovery because the thermal
  penalty is passed as `stressLoad` rather than `healthPenalty`
  (`livestock-tick.ts:946-948`, `livestock.ts:294-302`) - at 32-34 C the herd
  can still gain health while heat-stressed (M8).
- The attrition notice always names a predation enabling tool, even for a
  heat-only loss (L2).
- Heat-specific warnings exist only for broiler and feedlot; dairy, layer,
  sheep and swine get no pre-loss heat alert (M6).
- Heat mortality is a provisional `0.02/365` per hot day plus a small
  consequence share (`livestock-ration.ts:1133-1138`,
  `livestock-tick.ts:155-156`, `978-981`) with no calibration citation (M7).
- The heat-dome uplift is absent from hazard settlement (H1).

## Verdict

**Functional**: heat hazards mutate health, condition and head count, but the
warning and attribution layer is thin.
