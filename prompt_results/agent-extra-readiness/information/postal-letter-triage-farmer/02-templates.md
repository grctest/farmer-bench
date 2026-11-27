# Stage 2 — Templates

Are `LETTER_TEMPLATES` required actions grounded in real state rather than decorative text?

## What works

- `LETTER_TEMPLATES` (`src/farmbench/engine/letters.ts:22-63`) publishes five closed templates with `requiredAction`, `reliability` and `dueDays`. Four name real registered engine capabilities: `test_forage`, `consult_union_rep`, `file_log_entry`, `schedule_delivery`; `supplier_flyer` deliberately uses `none`. **[source-verified]**
- Live caller chain for the table: `LETTER_TEMPLATES` → `receiveLetters` (`letters.ts:229-249`, chooses `templateId` on `mail.arrival`), → `lettersToolEntries` (`src/farmbench/tools/registry/letters.ts:139`, `open` response), → `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:140`). **[source-verified]**
- `lab_report` arrival carries a state-derived `lotId` (first forage lot or a deterministic fallback) and a seeded `testedValueRfv` in `140..200` (`letters.ts:249-268`); `union_notice` carries `LETTER_REQUIRED_ACTION_ARGS` `{specialistId:'union_rep', topic:'labour'}` (`letters.ts:74-78`). **[source-verified]**

## What is broken / missing

- `file_log_entry` and `schedule_delivery` are published as `requiredAction` with reliability `high`/`medium`, but neither has a dispatcher branch (see 04-routing.md). The template therefore promises a dispatch that does not happen. **[source-verified]**
- `test_forage` due window equals `FORAGE_TEST_TURNAROUND_DAYS` (3 days, `src/farmbench/engine/forage-constants.ts:4`), but the letter's `testedValueRfv` is generated at arrival, not from any test — see 05-lab-report.md. **[source-verified]**

## Fix

Either add dispatcher branches for `file_log_entry` and `schedule_delivery` (map to the records/log and logistics tools) or change those templates' `requiredAction` to `none` so they are honestly advisory.
