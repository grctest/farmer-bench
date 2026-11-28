# Step 1 — Detect name-restatement comments

A fresh AST-free scan of all 618 `src/**/*.ts` files found 11,251 JSDoc blocks; a conservative name-equivalence heuristic flagged **1,085** whose first sentence merely restates the declared name. [runtime-probed]

Method [runtime-probed]: for each `/** … */` block immediately preceding a `function`/`const`/`class`/`type`/`interface`/`enum`, compare a ≤60-character first sentence against the camel-case-split symbol name; count when every name word appears in the sentence. This over-counts intent-bearing one-liners (e.g. "Loads the bundled crops catalog and validates it." → `loadCropsCatalog`), so the number is a **candidate ceiling**, not a confirmed defect count.

Unambiguous restatements confirmed verbatim [source-verified]:

| File:line | Comment | Symbol |
|---|---|---|
| `catalog/provisional.ts:25` | `/** Provisional. */` | `provisional` |
| `cli/commands/replay.ts:75` | `/** Run replay. */` | `runReplay` |
| `cli/commands/report.ts:1,6` | `/** Run report. */` | `runReport` |
| `engine/ancillary-income.ts:202` | `/** Require non negative. */` | `requireNonNegative` |
| `engine/crop-quality.ts:37,42` | `/** Clamp. */`, `/** Assert finite. */` | `clamp`, `assertFinite` |
| `engine/livestock-welfare.ts:279`, `engine/state/opening-scenarios.ts:133` | `/** Clamp. */` | clamp helpers |
| `engine/care.ts:547` | `/** Days since. */` | `daysSince` |
| `engine/clock.ts:19` | `/** Phase windows and provisional action budgets. */` | `PHASE_WINDOWS` |
| `core/units.ts:122`, `engine/bees.ts:356` | `/** Converts metric tonnes to kilograms. */`, `/** Returns pollination contribution score. */` | `tonnesToKilograms`, `pollinationContribution` |

`lat.md/code-quality-improvements.md:51` records the "full 1,676-comment boilerplate triage" as **not applied** [committed-artifact], consistent with the current source. No comment was deleted.
