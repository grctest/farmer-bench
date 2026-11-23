# Step 3 — Preserve coverage

**Goal:** enrich without deleting. `CONTRIBUTING.md:36` is explicit: "No comment
is ever deleted to 'clean up' — coverage stays at ~100%."

## Coverage baseline (read-only measurement)

- `grep -rEc "@lat:|/\*\*|\* |\*/" src/farmbench --include=*.ts` totals
  **18,095** comment-related lines across the source tree.
- Every symbol flagged in
  [step-1-detect-restatements.md](step-1-detect-restatements.md) already has at
  least one comment; the audit proposes **zero** removals.
- The five section-4 files with the sharpest need (`money.ts`, `units.ts`,
  `calendar.ts`, `errors.ts`, `canonical.ts`) are also the files that currently
  fail biome's format check on CRLF line endings (step 6). This is a
  line-ending defect, not a missing-comment defect; it must not be "fixed" by
  deleting or rewriting comments.

## Net effect of every proposed change

| Change type | Comment lines before → after | Coverage |
|---|---|---|
| Sharpen a summary line, add Purpose/Owner/Sync | 1 → 5–7 lines | increases |
| Add a symbol-level comment where only a module header existed (`ERROR_CODES`) | 0 → 5 lines at symbol | increases |
| Mirror a module-header contract at the symbol (`createFinanceSystem`, `buildObservation`) | 1 → 6 lines | increases |
| Reword a templated type-alias comment in place | 1 → 1–4 lines | unchanged or increases |
| Triage the ~1,676-comment backlog | no change in this audit | unchanged |

No proposal lowers the count. Where a thin comment already contains a useful
fragment (for example `STANDARD_SPATIAL`'s "Legacy-identical spatial defaults"
or `parseRulesetId`'s "failing closed"), the fragment is retained and
incorporated into the enriched text rather than replaced with filler.

## Backlink adjacency is part of coverage

A `// @lat:` backlink is itself a comment that must survive. In each proposed
rewrite the backlink stays on the same line, immediately above the JSDoc, with
the same target:

- `money.ts:4` → `[[core-primitives#Core primitives#Money and rounding]]`
- `calendar.ts:1` → `[[core-primitives#Core primitives#Calendar]]`
- `tick.ts:13-14` → `[[design-decisions#Design decisions#Comparability contracts]]`
  and `[[simulation#Simulation core#Tick ordering]]`
- `finance-system.ts:72-73` → `[[design-decisions#Design decisions#Hash order]]`
  and `[[finance#Finance and capital#Night settlement]]`
- `observe.ts:1064` → `[[design-decisions#Design decisions#Hash order]]`
- `tool-codes.ts:20-21` → `[[error-model#Error model#Tool result codes]]` and
  `[[tool-domains#Tool domains#Result codes]]`
- `errors.ts:1` → `[[error-model#Error model#Error taxonomy]]`

All eleven targets were confirmed to exist under `lat.md/` by direct grep
(step 5). The audit does not propose moving a JSDoc block above or below its
`@lat:` line.

## Already-intentful comments: leave them

Per spec step 3, these were read and deliberately not touched:
`core/units.ts#CANONICAL_UNITS/BUSHEL_WEIGHT_POUNDS/BushelCrop`,
`engine/finance-system.ts:1-9`, `tools/tool-codes.ts:10-18,40-46`,
`core/errors.ts:2-13`, `core/canonical.ts#compareCodeUnits`,
`catalog/schemas.ts#crop-id-comment`, `engine/apiary-quality.ts:11-23` enriched
neighbours, `engine/crop-zones.ts:109`. Adding redundant Purpose/Owner/Sync to
these would be noise, not enrichment.
