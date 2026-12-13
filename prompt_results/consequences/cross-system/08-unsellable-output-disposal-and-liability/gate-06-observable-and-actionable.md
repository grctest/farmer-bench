# Gate 6 — Observable and actionable

`buildObservation`, `get_food_safety_status`, waste/predation alerts and notice enabling tools disclose cause, ids, deadline and disposal action in time. Evidence class: **source-verified**; enabling-tool registration checked in the registry.

| Condition | Earliest observation | Discloses | Enabling tool | Registered |
|---|---|---|---|---|
| Lot hold / unsound grade | `get_food_safety_status`; `lotGradeHoldQuarantineBlock` on refusal | code, enabling tool | `get_food_safety_status`, `sample_lot`, `dispose_contaminated_eggs` | yes |
| Contaminated eggs | `FLOOR_EGG_DEGRADED` notice; `contaminatedEggLots` on `get_species_status` | lot ids | `collect_eggs`, `dispose_contaminated_eggs` | yes |
| Expired finished good | value-added expiry notice; `gradedLotSaleGate` `EXPIRED_PRODUCT` | lot and batch | `dispose_expired_finished_good` | yes |
| Unsafe forage | `UNSAFE_FORAGE_REFUSED` notice (Night) | lot id, block code | `sample_lot` / disposal | yes |
| Dead stock overdue | `DEAD_STOCK_OVERDUE` notice from `deadStockDisposalGate` | head count, deadline hours, oldest age | `manage_predation` | yes |
| Spill | `SPILL_PENALTY` + `COMMUNITY_COMPLAINT` notices | spill id, threshold, cap | `contain_spill` | yes |
| Waste inspection | `WASTE_INSPECTION` notice | sampled, missed, standing, liability | `get_waste_status` | yes |
| Notice to comply | `NOTICE_FINE` notices | day, daily fine, running total | `file_report` | yes |
| Insurance notice | `CLAIM_LATE`/`INSURANCE_CLAIM_FILED` result codes; `namedDeadlines` policy dates | due day | `report_crop_loss`, `appeal_insurance_denial` | yes |
| Pledge | lien refusal with `pay_off_lien`/`release_lien` | lot/machine id | `pay_off_lien`, `release_lien` | yes |

## Caveat found

The waste-inspection notice prints `standing <n>` but nothing applies that hit to persisted standing (F08-01), so the disclosed consequence is partly not real. The dead-stock Night check also hardcodes the 48 h midpoint deadline instead of the herd's condition-derived 24–72 h window (F08-03).

## Verdict

Gate 6 passes on disclosure (cause, ids, deadline, tool all present) with the F08-01 consequence caveat.
