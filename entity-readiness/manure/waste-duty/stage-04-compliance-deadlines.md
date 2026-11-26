# Stage 04 — Compliance and deadlines — waste duty

Gate classification: **Executed Partial; helpers Partial (F-14, F-17)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: `WASTE_COLLECTION_INTERVAL_DAYS = 7` | `waste-system.ts:20`, `:315-345` |
| source-verified: `DEAD_STOCK_DEADLINE_MIN_HOURS = 24`, `MAX = 72` | `waste-system.ts:42-44`, `#deadStockDeadlineHours:196-206` |
| source-verified: `NOTICE_TO_COMPLY_DAYS = 14`, `SPILL_RESPONSE_HOURS = 24` | `waste-system.ts:26`, `:29`, `:233-258` |
| source-verified: live spill/dead-stock checks | `automation.ts#advanceWasteInspectionNight:226-300`, `livestock-husbandry.ts:1380,1448` |
| source-verified/absent: notice-deadline/fine helpers have no callers | `waste-system.ts:233-258` only re-exported at `public/engine.ts:643-645` |
| source-verified: rider never active in live path | `waste-system.ts:603` defaults `riderActive:false`; `automation.ts:262-268` omits it |

## Full implementation trace

Public tool/action: `collect_waste`, `record_spill`, `contain_spill`, `perform_animal_care action:dispose`, `get_waste_status`, `get_spill_status`.

Schema/registration: registered once; guard codes registered.

Availability: collection/spill tools M/A/E; dead-stock disposal through animal care.

Handler → engine mutation: waste seam updated; Night posts spill penalty and complaint notices once per spill; dead-stock lateness handled in `livestock-husbandry.ts`.

Scheduler/Night: `advanceWasteNightTick` at `lending-night.ts:166`, `wasteInspectionOutcome` at `automation.ts:262`.

Observation/alert: `deadStockDeadlineHours` published in `observe-views.ts:854`; collection/spill notices dated.

Ledger/NAV/settlement: spill fines capped at available cash; notice-to-comply fine never charged; rider cover never applied.

Invariants: waste seam shape checked.

Evidence class: source-verified; no runtime probe.

## Conclusion

Collection, spill and dead-stock deadlines are live with real fines, but the 14-day notice-to-comply fine and the pollution rider are published helpers with no production caller — a material compliance gap against the prompt's claim.
