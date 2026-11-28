# Stage 2 — Templates

**Question:** do `LETTER_TEMPLATES` define required actions grounded in real state rather than decorative text?

## What works

- `src/farmbench/engine/letters.ts#LETTER_TEMPLATES:22-63` is a closed five-template map. Each entry publishes `label`, `subject`, `body`, `requiredAction`, `reliability` and `dueDays` — not free text. Live caller chain: `LETTER_TEMPLATES` → `receiveLetters` (`letters.ts:229`) → `manage_mail.receive` (`registry/letters.ts:105-122`) → `TOOL_REGISTRY` (`registry.ts`), so templates are rehearsed on a fixed-seed run. **[source-verified]**
- Three templates name executable engine actions: `lab_report → test_forage`, `union_notice → consult_union_rep`, plus `supplier_flyer → none` which is honestly advisory. `records_request → file_log_entry` and `delivery_confirmation → schedule_delivery` are grounded in real workflows but have no dispatcher branch (see Stage 4). **[source-verified]**

## What is broken / missing

- Two templates advertise a required action that no dispatcher implements. `LETTER_TEMPLATES.records_request.requiredAction = 'file_log_entry'` (`letters.ts:51`) and `delivery_confirmation.requiredAction = 'schedule_delivery'` (`letters.ts:59`) fall through the default branch of `letterDispatcher`. The required action is decorative for those letters. Finding F1 (HIGH). **[source-verified]**

## How to fix

- Either add real branches to `src/farmbench/tools/registry/letters.ts#letterDispatcher` mapping `file_log_entry` → `recordsToolEntries` and `schedule_delivery` → `logisticsToolEntries`, or fail closed in the default branch and change those templates' `requiredAction` to `none` so no letter claims a dispatch it cannot perform.
