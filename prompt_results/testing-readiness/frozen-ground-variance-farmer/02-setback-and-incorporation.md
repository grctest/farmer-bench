# Setback and incorporation

Design reading: `lat.md/environmental-systems.md#Manure application` describes
`manureSetbackCheck` as "free will with fines": a breach stays committable but cuts efficacy
and records a violation for the inspection lottery. `manureIncorporationTiming` cuts efficacy
when surface broadcast is left unincorporated, and `manureVolatilizationLossFraction` selects
the loss band.

## Source map (source-verified)

- `MANURE_SETBACK_M` — `src/farmbench/engine/manure-application.ts:560-564`: 30 m water,
  30 m well, 90 m house.
- `MANURE_SETBACK_FT` / `manureSetbackMetres` — `:573-629`: 200 ft high-quality water, 800 ft
  Outstanding Iowa Waters, 50 ft if incorporated within 24 h on the same date or with a 50 ft
  permanent vegetated buffer, 0.3048 ft->m.
- `manureSetbackCheck` — `:646-703`: validates finite non-negative distances, computes
  `waterOk`/`wellOk`/`houseOk`, returns `breach` and `efficacyFactor: breach ? 0.5 : 1` with
  `setback_breach:*` warnings.
- `manureIncorporationTiming` — `:717-750`: for `surface_broadcast`, `hours <= 96` is on time;
  an unreported time is treated as past four days (`efficacyFactor: 0.7`,
  `incorporation_late:surface_manure_past_4_days`), matching the worst-case volatilization
  band.
- Live handler `applyManure` — `src/farmbench/tools/registry/manure.ts`:
  - distances, water class, 24 h same-date flag and buffer come from the field record
    (`:557-576`), and caller waterClass/buffer/incorporation flags are echoed as ignored when
    the field does not stamp them (`:540-556`);
  - unknown distances are not treated as compliant: `efficacyFactor *= 0.5` and a
    `manure_runoff` violation (`:577-589`);
  - a setback breach multiplies by `setback.efficacyFactor` and records a violation
    (`:590-598`);
  - late incorporation multiplies by the timing factor and records a violation
    (`:599-611`).

## Runtime probe (runtime-probed, seed 1, day 2)

`apply_manure` for 1 kg poultry litter, 10 acres, surface broadcast, 200 h to incorporation,
no field distances stamped:

- warnings: `setback_unknown:state_distances_required`,
  `incorporation_late:surface_manure_past_4_days`;
- `efficacyFactor: 0.175` = 0.5 (calendar winter ban) x 0.5 (unknown setback) x 0.7 (late
  incorporation).

A caller `waterClass`, `permanentVegetatedBufferFt` or `incorporatedWithin24hSameDate` cannot
forge a mitigation: those values are read from `field`, and caller copies are echoed as ignored
(source-verified). The start field has at least one distance missing, so the unknown-distance cut
fires on a fresh run.

## Conclusion

Both gates bite at settlement and both are driven by state, not caller claims. The efficacy
cuts do stack, and the result exposes only the final factor plus warning strings (F-5).
