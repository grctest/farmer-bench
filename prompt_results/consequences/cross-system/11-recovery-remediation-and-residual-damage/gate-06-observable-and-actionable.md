# Gate 6 — Observable and actionable

`buildObservation`, alerts and enabling tools disclose damage, cost and deadline before the recovery window closes. Evidence class: **source-verified**; registration checked.

| Condition | Observation | Discloses | Enabling tool | Registered |
|---|---|---|---|---|
| Withdrawal | herd detail `withdrawal`; sale readouts | product, days remaining | `manage_livestock action:treat` | yes |
| Clinical sickness | herd status, sale refusal | `CLINICAL_SICK` | `manage_livestock action:treat` | yes |
| Sprayer residue | `sprayerHygieneAlerts`, status | residues, cleanout days, per-field factors | `manage_sprayer clean` | yes |
| Rinsate | status counts | pending rinsate | `manage_sprayer rinsate` | yes |
| Machine damage | shop alerts, service due, grounded notice | machine, ready tick, quote | `repair_machine`, `manage_shop` | yes |
| Wet grain / drying need | storage status, wet holding alerts | moisture, dryer option | `manage_storage dry_batch` | yes |
| Replant window | work-window and planting-window deadlines | final planting day, late tiers | `plant_field` | yes |
| Residue NAV | `get_food_safety_status` | result, fine | `sample_lot` | yes |
| Perennial injury | `perennialBlockAlerts` | block, care tool | `prune_perennial_block` | yes |
| Custom work | `record_ancillary_income` refusal with `NO_WORK_EVIDENCE` | evidence requirement | completed work order | yes |
| Insurance | deadlines and claim codes | due day, missing docs | `report_crop_loss` | yes |

## Caveat

For spray residue above the published refusal threshold, the alert/status surface exists (`manage_sprayer status`), but the documented sale-side refusal `RESIDUE_REFUSAL` is never raised at an outlet (F11-02), so the disclosed consequence is weaker than the documentation.

## Verdict

Gate 6 passes on disclosure.
