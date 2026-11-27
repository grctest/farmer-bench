# Stage 8 — Evidence and settlement

## Question

Does the delayed, noisy value reach cash and state rather than instant ground truth?

## Intended contract (docs)

`lat.md/design-decisions.md#Evidence over claims:37-41` and `lat.md/information-programs.md#Information, programs, and insurance:3-5` frame information as something an agent pays for to reduce uncertainty and target inputs; `lat.md/scoring.md#NAV and outcomes:7-11` makes NAV the source of truth for value.

## What works

- The test costs real cash and posts a balanced ledger entry (`P1`: −3,000 cents, `professional_fees`/`cash`); the record is persisted on the field (`soilTests`) and validated by `assertSoilTestRecord` (`soil-test.ts:569-679`).
- The record reaches real reads: `get_soil_report`, `get_soil_status`, `get_corn_mrtn_n_rate_band`, and the lime-retest freshness check all consume it (Stages 3, 5, 6).
- The credit reaches real soil state and a real fertilise work order (`P1`, `P4`), so it is not purely advisory.

## What is broken or missing for an AI agent

- **The state effect arrives before the evidence does.** The only durable state mutation from the credit is the submission-time `applyNutrientFlux` (`field-work.ts:817-822`), while the record that would justify it is still `pending` (`P1`, Stage 3). There is no post-availability settlement that consumes the stored result; once the report flips to `complete`, nothing further changes state (`P1`: soil nitrate stayed 65.375).
- **A full seed-1 season shows no realized value from the test.** `P5` (1,460 phases, two otherwise identical runs): control `profitCents:-1,760,487`, `terminalNav:24,825,513`; soil-test-all `-1,763,487`, `24,822,513`. The entire difference is the −3,000 cent fee. In this no-crop year the credit never converted into yield or cash, so the agent paid for information that changed only a read surface plus an early soil number.
- **`compareInfoDates` / `infoNotExpired` do not gate the credit** (Stage 6), so even a stale completed test would continue to adjust the advisory band; no expiry ever forces a retest.

## Fix

1. Move credit settlement behind `soilTestResultAvailable` (Stages 3 and 5 fixes) and stamp the test as consumed, so state change and published evidence share the same boundary.
2. Wire the available credit into `createFertilizerWorkOrder` (Stage 7 fix 1) so it can change a real N rate and therefore yield/settlement; add a seed-1 planted-field comparison that asserts an NAV delta larger than the test fee when the credit is used.
3. Enforce a freshness window with `infoNotExpired` so a stale test cannot keep influencing the advisory band, and emit an agent-visible `needs_retest` alert when it expires.

## Evidence citations

`src/farmbench/tools/registry/field-work.ts#soil_test:769-823`; `src/farmbench/engine/soil-test.ts#assertSoilTestRecord:569-679`; `src/farmbench/tools/registry/observe.ts:628-644, 800-917`; `src/farmbench/engine/scoring.ts#scoreFarmRun:436-455`; `src/farmbench/engine/info-state.ts#infoNotExpired:183-192`; `P1`, `P5` fields `profitCents`, `terminalNav`, `cashDelta`, `nitrateAfterAvailable`.
