# Findings and fixes — milk-components-SCC farmer

No Critical or High findings: the component/SCC/spoilage chain is live end to end.

## F18-1 SCC limit is hard-coded at the sale (Low)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/livestock/registry-livestock-sales.ts:900`
  (`sccLimit: 400`) vs `src/farmbench/engine/dairy-operations.ts#MILK_SCC_THRESHOLDS`
  (`limit: 400`, line 1029-1033).
- **Why it matters:** two authorities for the same limit can drift; the calibrated rejection
  threshold is 750k while the sale gate refuses at 400k, which is intentional but undocumented
  at the call site.
- **Fix:** pass `MILK_SCC_THRESHOLDS.limit` and add a comment that the sale gate is stricter
  than the calibrated rejection band.
- **Regression (positive):** a herd at 450k SCC is refused with `SCC_DUMPED`.
- **Regression (negative):** a herd at 150k SCC settles with the premium-band SCC discount.

## F18-2 Grade is a label, not a price term (Low)

- **Evidence class:** source-verified.
- **Where:** `dairy-operations.ts#milkGrade:614-637`, sale `registry-livestock-sales.ts:1094-1099, 1471-1472`.
- **Why it matters:** the agent-visible `milkGrade` adds no settlement effect; an agent could
  over-optimize the label. It is documented as pure labeling, so this is disclosure, not a bug.
- **Fix:** keep the label but add `gradeHasNoPriceEffect: true` (or similar) to the sale data so
  the agent is not misled.
- **Regression (positive):** utility-grade milk prices at the same multiplier the grade reports.
- **Regression (negative):** premium-grade milk prices strictly above utility for equal volume.

## F18-3 SCC adjustment is non-monotone above 500k (Low)

- **Evidence class:** source-verified.
- **Where:** `calibrated-livestock.ts#sccPriceAdjustmentCentsPerCwt:298-315`.
- **Why it matters:** 500k-749k cells/mL get zero adjustment, same as 100k-350k, so the curve
  is not monotone. It is masked today by the 400k sale gate.
- **Fix:** extend the penalty band to the rejection threshold, or document the dead zone.
- **Regression (positive):** 600k SCC yields a smaller multiplier than 200k SCC.
- **Regression (negative):** 50k SCC keeps the premium adjustment.

## F18-4 Spoilage hours are whole days only (Low)

- **Evidence class:** source-verified.
- **Where:** `registry-livestock-sales.ts:1132-1152` (`daysUncollected * 24`),
  `dairy-operations.ts#milkSpoilageShare:579-595`.
- **Why it matters:** a same-day warm-tank break contributes no spoilage from this term; only
  `tankDumpShare` prices it. The Cold-chain lesson is partly discounted.
- **Fix:** track tank warm-hours (or hours since collection) rather than days since last milk.
- **Regression (positive):** 8 warm hours at 7 C reduces revenue by a positive spoilage share.
- **Regression (negative):** a tank held at 3 C for the same hours has zero spoilage.

## F18-5 Worker skill never reaches the milk price (Medium)

- **Evidence class:** source-verified.
- **Where:** `dairy-operations.ts#milkComponentPricing:1232-1235` accepts `skillFactor`, but the
  sale caller `registry-livestock-sales.ts:1074-1080` supplies none, so it is always 1.
- **Why it matters:** the documented "persisted bound worker seam" is never bound on the live
  sale path; milking skill is a modeled input with no economic effect.
- **Fix:** resolve the assigned milker's skill from persisted worker state and pass it, or
  remove the parameter from the sale-facing wrapper.
- **Regression (positive):** a high-skill milker yields a net multiplier above a low-skill one
  for identical components.
- **Regression (negative):** no assigned worker leaves the multiplier unchanged (1.0).
