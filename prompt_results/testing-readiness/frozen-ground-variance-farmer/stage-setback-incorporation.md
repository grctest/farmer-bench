# Stage: setback and incorporation gates

Design intent: `lat.md/environmental-systems.md#Manure application` says
`manureSetbackCheck` is free-will-with-fines and `manureIncorporationTiming` cuts efficacy when
surface broadcast is left unincorporated.

## Setback path (source-verified)

- `src/farmbench/engine/manure-application.ts#manureSetbackCheck` compares field distances with
  `manureSetbackMetres` (200 ft high-quality water, 50 ft mitigated, 800 ft Outstanding Iowa
  Waters, 30 m ordinary) and well 30 m / house 90 m. It returns `breach`, per-leg booleans and
  `efficacyFactor: breach ? 0.5 : 1`.
- The tool reads distances and mitigation stamps from field state:
  `distanceToWaterM/WellM/HouseM`, `waterClass`, `incorporatedWithin24hSameDate`,
  `permanentVegetatedBufferFt`. Caller hints for those are echoed as ignored unless the field
  already carries the stamp (`src/farmbench/tools/registry/manure.ts` lines 544-560).
- Unknown distances are not treated as compliant: any missing distance halves efficacy and
  records a `manure_runoff` violation (lines 581-593).
- A breach halves efficacy again and records another `manure_runoff` violation (lines 594-602).

## Incorporation path (source-verified)

- `manureIncorporationTiming` returns `efficacyFactor: 1` for non-surface methods and for
  surface broadcast incorporated within 96 h; an unreported time or > 96 h returns
  `onTime: false`, `efficacyFactor: 0.7` and `incorporation_late:surface_manure_past_4_days`.
- The tool multiplies efficacy by 0.7 and records a `manure_runoff` violation (lines 603-615).
- The nutrient calculation already applies volatilization loss by method/time
  (`manureVolatilizationLossFraction`: 0.05 / 0.225 / 0.4), so the 0.7 is an additional
  efficacy cut, not the volatilization band.

## Penalty stacking (source-verified)

`src/farmbench/engine/compliance.ts#recordViolation` appends a new row every call; it has no
dedupe. One spread can therefore append:

- `manure_window` (winter rule) and `manure_frozen` (soil <= 0 C) for the same frozen-ground
  breach - efficacy 0.25;
- up to four `manure_runoff` rows (unknown distances, setback breach, late incorporation, unsafe
  store);
- a `community_complaint` row, because `priorRunoffBreaches` is counted on `flagged` **after**
  this call's own records were written, so the `>= 3` "repeat" test can fire on the first
  application.

## Rejection codes

No hard rejection: the spread posts. The tool returns `OK` with `warnings` and
`efficacyFactor`; violations are persisted for the inspection lottery.

## Verdict

- Both gates bite at application: **PASS**.
- One breach is recorded once: **FAIL** (F2).
