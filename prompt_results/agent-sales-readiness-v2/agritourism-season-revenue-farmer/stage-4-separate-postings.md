# Stage 4 - Separate postings

Do the owner-hour conflict and the balanced labour posting settle separately from the
revenue?

- Probe command (intended): `bun run farmbench smoke --seed 1`, host `harvest_dinner`
  with enough heads to exceed the 8 owner-hour daily cap, and inspect the ledger legs for
  the revenue and labour memos.
- Fixed seed: `--seed 1`.
- Observed ledger delta: **not re-probed** (source-only).

## Source symbols inspected

- `src/farmbench/engine/diversified-enterprises.ts#hostAgritourism` :539-564 (owner-hour
  cap), :573-604 (two balanced postings), :611-619 (event record).
- `src/farmbench/engine/ancillary-income.ts#ownerHourConflict` :87-94; callers
  `src/farmbench/engine/custom-job-market.ts:381` and
  `src/farmbench/tools/registry/finance.ts:2779`.
- `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries`
  :150-190.

## Verdict: works

- The event books revenue and labour as two separate balanced entries: cash debit /
  `other_income` credit for revenue, then `custom_work` debit / cash credit for labour
  (`hostAgritourism` :579-604). Cash is rebalanced from the ledger afterwards.
- The owner-hour cap is enforced on the aggregate of the day's hosted events against the
  published 8-hour budget (:539-564), and the shared `ownerHourConflict` helper is live in
  the custom-work and ancillary paths, so the farm's owner hours are one budget.
- The labour cost must be affordable before hosting (`INSUFFICIENT_FUNDS`, :576-578).
- The event record persists `revenueCents` and `labourCostCents` separately (:611-619).

No defect found in this stage.

Findings: none.
