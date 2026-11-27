# Stage 5 — Colony impact (mite seasonality)

**Intent.** Do uncontrolled mites weaken colonies, reduce honey gain and raise winter loss?

**Source-verified chain.** `updateColony` (`bees.ts:325-353`) debits 0.5 health per tick whenever `miteLevel > 0.5`, and `honeyKg` accrual is multiplied by `healthPct/100` (`:333-338`). `deriveWinterRisk` (`:263-273`) marks medium/high risk when `miteLevel > WINTER_RISK_MITE_THRESHOLD (0.25)`. At winter settlement, `winterLossFraction({miteLevel})` (`calibrated-livestock.ts:374-391`) adds `0.25*miteShare` to the 0.30 base loss; runtime probe: mite 0.6 vs 0.05 changes loss by ≈0.14. `apiaryAlerts` surfaces high health / mite notices (`bees.ts:758-775`).

**Verdict:** health, honey and mortality effects are all live; neglecting mites is genuinely punished. No finding at this stage.
