# Findings and fixes - milk components / SCC

Severity: **High** = wrong money or blocked loop; **Medium** = conflicting gates or a hidden decision input; **Low** = latent/reporting. Evidence is source-level with live-caller chains; no runtime probe was run (rerun rules).

## F-18-01 - Medium - Two cold-chain gates disagree; the graded tank-dump discount is unreachable at sale

**Evidence.** `src/farmbench/engine/dairy-operations.ts#milkOutletBlock` (911-991) allows a sale with `payableMultiplier = netMultiplier * (1 - dumpShare)` while `dumpShare < 1`. `src/farmbench/tools/livestock/registry-livestock-sales.ts:1020-1055` then calls `milkAndBlock` with the same `tankTempC`, and `src/farmbench/engine/dairy-operations.ts#tankCoolingOk` (179-184) blocks the sale above 4 C. `tankDumpShare` (642-655) is only positive above 4 C, so the discount lines at `registry-livestock-sales.ts:1271-1300` can only execute with a zero share.

**Impact.** The documented graded cold-chain loss is dead code; the real policy is binary at 4 C. An agent reading the outlet gate (which says "allowed, partly payable") is contradicted by the handler (which refuses).

**Fix.** Pick one policy: keep only the >=9 C block and let the graded shares price warm milk, or keep the >4 C block and remove the graded lines. Never have two gates in one handler.

## F-18-02 - Medium - Milk components and the settlement multiplier are invisible before sale

**Evidence.** Milk lots persist `milkFatPct`, `milkProteinPct`, `scc`, `grade`, `netPriceMultiplier` (`src/farmbench/tools/livestock/registry-livestock.ts:2015-2027`), and settlement reads them (`registry-livestock-sales.ts:1177-1191`, `1254-1265`). The saleable-lot observation (`src/farmbench/engine/observe-views.ts:860-951`) publishes none of them, and `get_dairy_status` (`src/farmbench/tools/registry/animal-care.ts:2282-2337`) publishes SCC/mastitis/tank but not fat/protein/multiplier.

**Impact.** The agent cannot reconcile the milk check or compare outlets before selling; the whole component edge is only visible after settlement.

**Fix.** Project the persisted lot fields into the saleable-lot slice and add `deriveMilkComponents` output plus `netMultiplier` to `get_dairy_status`.

## F-18-03 - Low - Milk grade labels live in `lot.grade` and would take the default haircut on a generic path

**Evidence.** `milkGrade` returns `premium`/`standard`/`utility` (`dairy-operations.ts:757-780`); they are not rows in `GRADE_DISCOUNTS` (`grade-discounts.ts`), whose fallback is `DEFAULT_GRADE_DISCOUNT` 0.05. The milk sale guards this by setting `productGrade = null` (`registry-livestock-sales.ts:681-693`).

**Impact.** Correct today, but any outlet that reads the grade generically would clip 5% from every milk lot and treat all three grades alike.

**Fix.** Store the milk grade in a dedicated field, or add the three labels to `GRADE_DISCOUNTS` at 0.

## F-18-04 - Low - Spoilage is priced from whole days uncollected, not warm-tank hours

**Evidence.** `registry-livestock-sales.ts:1280-1300` computes `daysUncollected` from `herd.lastMilkDay` and calls `milkSpoilageShare(tankTempC, daysUncollected * 24)`; `dairy-operations.ts#milkSpoilageShare` (722-738) needs hours.

**Impact.** A tank that has been warm for most of a day but was milked today shows zero spoilage; only `dumpShare` applies.

**Fix.** Persist warm-tank hours on the herd and pass them directly.

## F-18-05 - Low - `milkAndBlock` is a gate, not a two-product helper (audit-record correction)

**Evidence.** `dairy-operations.ts#milkAndBlock` (786-840) returns `{milkKg, dumpedKg, somaticCellCount, saleBlocked, blockReason}`; callers are gates (`registry-livestock.ts:1683`, `registry-livestock-sales.ts:1020`, `livestock-cohorts.ts:1108`). The second dairy outputs are `PROCESSING_LINES.cheese`/`butter` (`value-added-processing.ts:57-83`).

**Impact.** None in code; the stage prompt's "milk and block" premise is a naming misread and should not be recorded as a missing product.

**Fix.** None - documentation note only.
