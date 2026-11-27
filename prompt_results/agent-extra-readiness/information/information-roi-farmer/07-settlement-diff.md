# Stage 7 — Settlement diff

Does the changed decision land in cash, NAV or a different lot, yielding measurable ROI?

## What works

- The scouting path has a settlement consequence: `scoutingEfficacyFactor` multiplies spray efficacy in `src/farmbench/engine/crop-operations.ts:672`, which changes crop quality/yield and therefore sale value; the visit itself debits `scoutingCostCents` (`info-economy.ts:569,615`). A differential NAV is plausible by construction. **[source-verified]**
- `testForageLot`-style revaluation (`forage.ts:568-589`) shows how a paid info result can reprice an inventory lot, but that is the letters seam, not this A/B. **[source-verified]**

## What is broken / missing

- The A/B cannot be completed through the public surface because two purchase tools are schema-blocked and the trial output is inert; therefore no settled ROI number is published by the benchmark for paid information. **[source-verified]**
- `get_value_of_information` reports no realized ROI, only inputs and estimates (`info-value.ts:91-120`). **[source-verified]**
- No runtime probe was run, so no cash/NAV diff is claimed. **[environment-verified]**

## Fix

Add a `paidInformationRoi` evidence field computed by a scripted A/B (`--seed 1` with and without `scout_field_visit`), comparing cash, NAV and lot choice at settlement; require it in the validity evidence bundle if the docs promise ROI.
