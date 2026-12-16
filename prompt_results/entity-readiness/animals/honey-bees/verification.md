# Verification - honey bees

## Checked

- Source-first document read.
- Current source: `apiary.json`, `animals.json` bees row, `buy_livestock` bees rejection, `apiary-gates.ts` constants and `splitGate`, `bees-mite-constants.ts`, `bees.ts` update/split/winter/storage/hive-value paths, `bees-winter-storage.ts`, `apiary-quality.ts#honeyGrade`/`honeyGradeFromHiveState`, `apiary-booking-fee.ts`, `apiary-contracts` invariant, bee chore registry.

## Not checked

- No test/provider/dispatcher probe. Winter loss, honey grade multiplier to cash, pollination yield sensitivity, and chore capacity accounting are unproven at runtime.

## Evidence classes

source-verified - committed-artifact - runtime-probed (none) - historical.
