# Findings and fixes - manure management plan

Fixed setup for any future runtime evidence: seed **42**, `realism_v1`, standard diversified farm, 365 days. Runtime was **not re-probed**.

## MMP-01 - Land return has no spreader capacity, machinery, labour or cost

- **Severity: Medium**
- **Evidence class: source-verified**
- **Where:** `src/farmbench/tools/registry/manure.ts:840-852` (the `apply_manure` entry and its own admission at `:849`); `applyManure` has no machine or capacity gate.
- **Why it matters:** The brief's failure list includes insufficient spreader capacity, but the path is free and instant: no machine binding, no hours, no labour, no cash. Nutrients can be moved from storage to fields with no operational friction, so the herd/storage side is constrained while the land-return side is not.
- **Exact fix:** Require a capable spreader machine and couple the application to `createOperationWorkOrder` (or at least book machine hours plus a per-load cost), reuse `haulLoadGate`-style capacity, and refuse with `NO_CAPABLE_EQUIPMENT` plus `enablingTool: buy_machine` when none is free. If the cost stays out of scope, publish the omission in the tool description and a NAV/economic note rather than only in the entry text.
- **Positive regression:** Applying manure with no spreader returns a specific refusal and leaves the field and storage unchanged; with a spreader, hours and cost post once.
- **Negative regression:** The nutrient computation and setback/winter gates still produce identical field N/P/K for the same inputs.

## MMP-02 - Late penalty is priced from stale filed capacity

- **Severity: Medium**
- **Evidence class: source-verified**
- **Where:** `src/farmbench/engine/compliance.ts#sweepMmpDeadlines:647-660` uses `plan.filings[last].animalUnitCapacity`.
- **Why it matters:** `manureManagementStatus` derives the current effective AU from live facilities and herds, but the Night penalty reads the capacity frozen at the last filing. A farm that grows after filing pays a penalty below its current classification, and a farm that shrinks overpays.
- **Exact fix:** Persist the effective AU on the plan each Night (a cheap state-derived field) and price the penalty from that, or pass the catalog-derived status into the sweep. Keep the filing record as historical evidence.
- **Positive regression:** After head is added, the next late penalty reflects the higher AU.
- **Negative regression:** With no change since filing, the penalty equals today's amount.

## MMP-03 - Exact-500 AU boundary disagrees with the published wording

- **Severity: Low**
- **Evidence class: source-verified**
- **Where:** `src/farmbench/engine/manure-management.ts#mmpApplicable:152-154` (`>`), `MMP_ANIMAL_UNIT_THRESHOLD:17`; tool text `src/farmbench/tools/registry/manure.ts:753-755`.
- **Why it matters:** At exactly 500 AU the status is `safo_exempt` while the agent-facing text speaks of being "at or above" the threshold. An agent planning at the boundary gets a contradictory answer.
- **Exact fix:** Pick the statutory reading (CFO is over 500 AU, so strict `>` may be right) and make the text say "above 500 AU"; or change to `>=` if the intended rule is inclusive. Add a boundary test at 499.99/500/500.01.
- **Positive regression:** The status and the text agree at exactly 500.
- **Negative regression:** 500.01 AU is required and 499.99 is exempt.

## MMP-04 - NAV subtracts paid filing fees as a liability

- **Severity: Low**
- **Evidence class: source-verified**
- **Where:** `src/farmbench/engine/scoring-nav-helpers.ts#complianceLiabilityNavValueCents:81-90`, consumed via `src/farmbench/engine/scoring.ts#computeNav` (`complianceLiabilityNavCents:867-869`, `1001-1003`).
- **Why it matters:** The filing fee is posted to `professional_fees`/`cash` at filing (`src/farmbench/tools/registry/compliance.ts:209-216`). Counting it again as a liability for five years understates NAV by the fee and makes the retained-record window look like an unpaid debt.
- **Exact fix:** Return zero for filings whose fee is already paid (all current filings), or model retention as an operating cost rather than a liability. If the intent is a provision for future retention cost, give it its own non-overlapping amount.
- **Positive regression:** Filing an MMP leaves NAV unchanged except for the fee already expensed.
- **Negative regression:** Unpaid arrears (`annualFeeDueCents`) remain visible as an obligation until paid.

## MMP-05 - Economics not evidenced

- **Severity: Low**
- **Evidence class: source-verified for provenance; needs-runtime for the economic claim**
- **Where:** provisional manure and fee values across `src/farmbench/engine/manure-management.ts` and `src/farmbench/engine/manure-storage.ts`; no fixed-seed season.
- **Why it matters:** Whether the MMP pays for itself through retained nutrients versus fees and fines cannot be shown from source.
- **Exact fix:** Run a fixed-seed 365-day season with manure application and record fees, fines, nutrient value returned and NAV; repeat one season.
- **Positive regression:** The season reconciles and the nutrient value exceeds fees.
- **Negative regression:** A high-overflow seed shows a net cost without a harness fault.
