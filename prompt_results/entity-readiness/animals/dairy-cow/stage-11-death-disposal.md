# Stage 11 - Death, disposal and disease failure

**Verdict: partial.** No runtime probe.

## Evidence matrix

| Requirement | Expected | Actual source | Class | Verdict |
|---|---|---|---|---|
| Death settles head + value once | yes | `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality` (integer head loss plus fractional mortality debt) and `src/farmbench/engine/livestock-value.ts#applyMortalityWriteDown`/`livestockWriteOffEntries`; the herd tick appends a `death` movement so the disposal clock sees the carcass. | source-verified | met |
| Mortality hazard is real | yes | Night mortality from health, feed/water shortfall, thermal, disease, within-herd prevalence, grazing overstock, hazard lots; dairy mastitis ≥4 cases adds `0.02/365` daily. | source-verified | met |
| Dead/withdrawn cow cannot become cash | yes | Sale gate refuses dead individual ids with `DEADSTOCK_NOT_SALEABLE` (registry-livestock deathstock path maps to the registered code), and the processor/auction paths run the same gate. Paid disposal retires the dead rows so the gate clears afterwards. | source-verified | met |
| Ledger/invariants reject a receivable for a dead, withdrawn or heat-blocked cow | yes | Product sale gates run before `postLedgerEntry`; a refused lot returns the pre-audit state. The ledger balanced-posting invariant and unique-id/head sweeps guard the rest. | source-verified | met |
| Mastitis surge is durable and observable | yes | cases and SCC persist on the herd; `HERD_ATTRITION` and milk SCC/grade readouts surface it; `manage_dairy action=treat_mastitis` is the paid cure with withdrawal. | source-verified | met |
| HPAI isolation + 14-day hold is durable and observable | yes | persisted `disease` (quarantine, 14 days) plus `milkHoldUntilTick` tick stamp; `MILK_HOLD` and herd health readouts name it; no caller flag clears it. | source-verified | met (not executed) |
| Tank full dump is a durable failure | yes | `tankTempC` persists; full dump zeroes product units and emits a `COOLER_FAILURE` notice. The ledger memo is economically neutral (D-F11), so the durable loss is the destroyed product, not the posting. | source-verified | partial |
| Rollback on a blocked shipment | yes | `sellLivestockProduct` returns `preAuditState` for `MILK_HOLD`, `SCC_DUMPED`, `COOLER_FAILURE`, `WITHDRAWAL_BLOCKED`, `INVALID_SALE` before cash or inventory changes; collect returns the herd with product units decremented on a milk block (the milk is dumped, not kept). | source-visible | met at source |

## Trace

- Tools: `manage_livestock` (`dispose`, `depopulate`, `sell`), `manage_dairy` (`treat_mastitis`, `clean_spill`, `repair_fire`), `sell_product`, `report_disease`.
- Handler: `registry-livestock.ts`, `registry-livestock-sales.ts`, `animal-care.ts`.
- Engine: `settleMortality`, `removeHeadAndValue`, `livestockWriteOffEntries`, `disposalCompoundCharge`, `livestock-husbandry.ts#disposalCompoundCharge`, `dairy-operations.ts#consumeDairyIncidentTick`.
- Night: mortality settlement; disposal compounding; reportable disease aging.
- Persisted: head, value, death movements, `disposalCompoundedMovementIds`, individual statuses.
- Observation: `HERD_INFECTION`, `HERD_PREVALENCE`, `COOLER_FAILURE`, `WARM_TANK`, `MILK_HOLD`, deadstock alerts.
- Ledger/NAV: mortality write-off; disposal cost; dump memo.
- Invariants: balanced ledger, herd value/head consistency, no negative head.

## Notes / limits

- A dead cow still contributes `valueCents` until the mortality write-down runs that Night; a sale in the same phase is blocked by the deadstock gate.
- No runtime was run, so the 14-day hold clearing and the post-disposal gate clearing are source claims only.
