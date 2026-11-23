# Step 2 — Enrich in place

**Goal:** rewrite each flagged comment so it states Purpose (who reads it and
what decision it carries), Owner (which module/domain owns the definition and
its invariants), and Sync (filenames, ordering, units, authority, ranges),
without changing code, names, values, or exported surfaces.

## The enrichment recipe (applied as text only)

1. Keep the existing first summary line, sharpen it if it is a bare restatement.
2. Add a blank ` *` line, then `Purpose: ...`, `Owner: ...`, `Sync: ...` lines,
   matching the established style in `core/units.ts`, `engine/tick.ts`,
   `engine/finance-system.ts`, `tools/tool-codes.ts`, and
   `catalog/schemas.ts#crop-id-comment`.
3. Put domain-specific facts in the Sync line: fixed orderings, unit, calibration
   or provisional status, authority (which list/table/CLI flag), and valid range.
4. Leave any `// @lat:` line immediately above the JSDoc byte-for-byte; never
   re-point it (step 5).
5. Never remove a comment to "clean up" (step 3).

## Symbols selected for enrichment

Each row maps to the finding in [findings-and-fixes.md](findings-and-fixes.md)
that contains the exact proposed comment text.

| Finding | File | Symbol(s) to enrich |
|---|---|---|
| F-01 | `src/farmbench/core/money.ts` | `Money` (`:5`) |
| F-02 | `src/farmbench/core/calendar.ts` | `DAYS_PER_CROP_YEAR`, `PHASES_PER_DAY`, `TICKS_PER_CROP_YEAR`, `CalendarMonth`/`Season`/`Weekday` (`:3-29`) |
| F-03 | `src/farmbench/engine/tick.ts` | `CANONICAL_SYSTEM_ORDER`, `TickSystemName`, `TickSystem` (`:15-48`) |
| F-04 | `src/farmbench/engine/run-config.ts` | `STANDARD_SPATIAL`, `REALISM_SPATIAL`, `parseRulesetId`, `parseSpatialCellM`, `parseLivestockDetail` (`:46-91`) |
| F-05 | `src/farmbench/engine/finance-system.ts` | `createFinanceSystem` symbol comment (`:74`) |
| F-06 | `src/farmbench/engine/observe.ts` | `buildObservation` symbol comment (`:1065`) |
| F-07 | `src/farmbench/core/errors.ts`, `src/farmbench/tools/tool-codes.ts` | `ERROR_CODES`, `ErrorCode`, `CANONICAL_TOOL_ERROR_CODES`, `CanonicalToolErrorCode` |
| F-08 | `src/farmbench/core/units.ts`, `engine/apiary-quality.ts`, `engine/elevator.ts`, `engine/crop-valuation.ts` | unit/physics/money/rule constants with missing unit or provisional status |
| F-09 | `src/farmbench/**` | generated-restament backlog; triage policy only, not a bulk edit |

The exact rewritten JSDoc blocks are specified once, in
[findings-and-fixes.md](findings-and-fixes.md), under each finding's **Fix**
bullet. This step deliberately does not duplicate that text.

## Non-goals (scope guardrails, spec §5)

- No code is reordered, deduplicated, renamed, or re-typed.
- No calibrated catalog value, bushel weight, GDD scale, golden hash, ruleset
  constant, or error/tool code string is changed.
- No control-flow restatement comments are added.
- Nothing under `prompts/`, `testing_prompts/`, `environmental-prompts/`,
  `sales-prompts/`, or any `agent-*` output is touched.
- Enrichment is conceptual only; the repository is untouched.

## Self-check performed

Each proposed rewrite was checked against the implementation it describes:
`Money = number & { brand }` and `moneyFromCents` guards integer cents
(`money.ts:6-10`); `DAYS_PER_CROP_YEAR = 365` and
`TICKS_PER_CROP_YEAR = DAYS × PHASES_PER_DAY` (`calendar.ts:4-8`); the 16-name
order and `assertSameSystemSet` (`:18-35,100-119`); the two ruleset sets and
three parsers (`run-config.ts:46-92`); the ten `finance/` night modules plus
consultation/manure/market-rhythm/strip-trials sequenced in fixed order
(`finance-system.ts:13-56,98-133`, with the day-365 patronage/tax-audit reorder
at `:98-116`); the delegated `compareCodeUnits` sorts
(`observe-views.ts`, `observe-alerts.ts`); 39 `ERROR_CODES` vs a
`Record<ErrorCode,string>` (`errors.ts:14-60`); and the boundary inventory test
(`tests/unit/tools/boundary.test.ts:212-230`). No proposed comment claims a
behavior the code does not have.
