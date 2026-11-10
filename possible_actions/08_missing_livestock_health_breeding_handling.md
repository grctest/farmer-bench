# 08_missing — Gap audit: livestock health, breeding & handling

Companion to `08_livestock_health_breeding_handling.md`. Same method and
verdict scale as `01_missing_soil_tillage_field_prep.md`.

All other gaps from this audit are integrated (AI semen/heat-detection/
conception rolls, dystocia/sire-size risk ladder, FEC-driven parasite
programmes with resistance, weight-estimated treatment precision with
withdrawal blocking, arrival standstill, cull economics, renderer/compost
disposal — see CHANGELOG Unreleased). Only the items below remain open.

## Partially supported

- **Quarantine specificity.** Generic `herdQuarantined` blocks and confinement
  outbreaks exist (`engine/livestock.ts`); no avian-specific
  movement-ban event was found in the tool path. Poultry-ban scenarios are
  generic.
- **Disposal clock.** `husbandry_task dispose` ($25) and a 50%-indemnity
  `depopulationPlan` under reportable standstill exist
  (`engine/care.ts`, `engine/livestock-reportable.ts`); no elapsed-since-death
  24–72 h timer. Leaving dead stock out is free.
