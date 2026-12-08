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
- **Re-verified:** `registry-livestock-sales.ts:900` and the collect gate
  `registry-livestock.ts:1663` both pass the literal `400`, while
  `MILK_SCC_THRESHOLDS.limit = 400` lives at `dairy-operations.ts:1029-1033` (source-verified).
  The scope is two call sites, not one.

## F18-2 Grade is a label, not a price term (Low)

- **Evidence class:** source-verified.
- **Where:** `dairy-operations.ts#milkGrade:614-637`, sale `registry-livestock-sales.ts:1094-1099, 1471-1472`.
- **Why it matters:** the agent-visible `milkGrade` adds no settlement effect; an agent could
  over-optimize the label. It is documented as pure labeling, so this is disclosure, not a bug.
- **Fix:** keep the label but add `gradeHasNoPriceEffect: true` (or similar) to the sale data so
  the agent is not misled.
- **Regression (positive):** utility-grade milk prices at the same multiplier the grade reports.
- **Regression (negative):** premium-grade milk prices strictly above utility for equal volume.
- **Re-verified:** grade is computed at `registry-livestock-sales.ts:1092-1099` (fallback) and
  echoed at `:1466-1472`, while revenue uses only `netMultiplier` at `:1113-1117`
  (source-verified).

## F18-3 SCC adjustment is non-monotone above 500k (Low)

- **Evidence class:** source-verified.
- **Where:** `calibrated-livestock.ts#sccPriceAdjustmentCentsPerCwt:298-315`.
- **Why it matters:** 500k-749k cells/mL get zero adjustment, same as 100k-350k, so the curve
  is not monotone. It is masked today by the 400k sale gate.
- **Fix:** extend the penalty band to the rejection threshold, or document the dead zone.
- **Regression (positive):** 600k SCC yields a smaller multiplier than 200k SCC.
- **Regression (negative):** 50k SCC keeps the premium adjustment.
- **Re-verified:** `calibrated-livestock.ts:282-316`; the 500k-750k fall-through returns
  `adjustmentCentsPerCwt: 0` at `:315` (source-verified).

## F18-4 Spoilage hours are whole days only (Low)

- **Evidence class:** source-verified.
- **Where:** `registry-livestock-sales.ts:1132-1152` (`daysUncollected * 24`),
  `dairy-operations.ts#milkSpoilageShare:579-595`.
- **Why it matters:** a same-day warm-tank break contributes no spoilage from this term; only
  `tankDumpShare` prices it. The Cold-chain lesson is partly discounted.
- **Fix:** track tank warm-hours (or hours since collection) rather than days since last milk.
- **Regression (positive):** 8 warm hours at 7 C reduces revenue by a positive spoilage share.
- **Regression (negative):** a tank held at 3 C for the same hours has zero spoilage.
- **Re-verified:** `milkSpoilageShare` has exactly one caller,
  `registry-livestock-sales.ts:1148-1152`, fed by `daysUncollected * 24` (`:1139-1151`);
  `milkSpoilageShare` itself is hours-based (`dairy-operations.ts:579-595`)
  (source-verified).

## [INVALIDATED] F18-5 Worker skill never reaches the milk price (Medium)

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

Invalidated: the skill seam *is* bound on the live path - `registry-livestock.ts:1710-1715`
passes `skillFactor: workerSkillFactor(state, boundMilker)` at collection, and the resulting
`netPriceMultiplier` is persisted on the milk lot (`registry-livestock.ts:1985`), which the sale
reads as lot truth at `registry-livestock-sales.ts:1046-1058, 309-335`. Only the sale-side
fallback re-derivation (`:1074-1080`) omits it, and that branch is skipped whenever a collected
lot exists. Milking skill therefore does reach the price; the original Medium is withdrawn.

## Enhancement pass summary

| Finding | Disposition |
|---|---|
| F18-1 | Confirmed Low; scope extended to the second hard-coded `400` at `registry-livestock.ts:1663`. |
| F18-2 | Confirmed Low; re-verified at `registry-livestock-sales.ts:1092-1099, 1113-1117, 1466-1472`. |
| F18-3 | Confirmed Low; re-verified at `calibrated-livestock.ts:282-316`. |
| F18-4 | Confirmed Low; sole spoilage caller re-verified at `registry-livestock-sales.ts:1139-1152`. |
| F18-5 | Invalidated: skill is applied at collection and travels on the lot's frozen multiplier. |

Counts: 4 confirmed, 0 corrected, 1 invalidated, 0 new. No finding was superseded and no
runtime probe was run.
