# Honey storage grade — bloom-spray pollination farmer

## Verdict

**Guarded.** Humidity-affected honey is downgraded in both grade and price multiplier.

## Design intent (lat.md)

`lat.md/enterprise-economics.md#Apiary quality` makes honey grade authority state-derived; prompt §3.4 requires `[[src/farmbench/engine/apiary-quality.ts#advanceHoneyStorage]]` and `apiaryStorageQuality` to downgrade humid honey.

## Current-source verification

- **source-verified** `apiary-quality.ts:270-298` — `advanceHoneyStorage` advances storage conditions day by day (humidity/moisture state).
- **source-verified** `apiary-quality.ts:299-350` — `apiaryStorageQuality` returns the worst of suitability and intrinsic grade with published price multipliers (1 / 0.9 / 0.72 / 0.4), so a humid store cannot hold grade A.
- **source-verified** `community.ts:335-347` blocks honey sales under withdrawal/traceability failure; the grade path is separate from the bloom-breach path.

## Observed state changes / rejection codes / score effects

- **source-verified:** successive humid nights lower the graded outcome/multiplier; bottling from that store prices at the reduced multiplier, not grade A.
- **Rejection codes:** `HONEY_WITHDRAWAL_ACTIVE` / `TRACEABILITY_INCOMPLETE` on the sale boundary; none at grading itself.
- **Score effect:** honey lot value and NAV reflect the downgrade.

## Gap

No functional gap.

## Fix direction (prose only)

None required. Optional: disclose current storage humidity and projected grade in the apiary status readout.

**Evidence: source-verified.**
