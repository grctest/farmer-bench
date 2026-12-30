# 04 — Baseline compare

## Scope

Does `comparePerformanceProfile` compare p95 against `PERFORMANCE_BASELINE`
tolerances?

## Source trace

- `PERFORMANCE_BASELINE` (`src/farmbench/validity/performance.ts:678`) pins
  `toleranceMultiplier: 3` and seven expected p95 values: `scoring_full` 250,
  `phase_commit` 500, `archive_write` 2,000, `archive_verify` 2,000,
  `manifest_write` 1,000, `grid_night_close` 100, `provider_day` 120,000 ms.
- `comparePerformanceProfile` (`:778`) first calls
  `requiredProfileFailures` — every label in `REQUIRED_PROFILE_LABELS` (`:693`)
  must appear exactly once and carry a baseline entry — then for each sample
  computes `limit = Math.ceil(expected * toleranceMultiplier)` and fails when
  `sample.p95Ms > limit`.
- `comparePerformanceProfileStrict` (`:798`) additionally fails any sample label
  without a baseline entry.
- `performanceProfileGate` (`:874`) delegates to the strict or non-strict
  comparison based on `options.strict`.

## Runtime probe

`runPerformanceProfile({samples: 3, warmupSamples: 1})` produced:

| Label | p50 ms | p95 ms | Baseline | Limit (×3) | State |
|---|---:|---:|---:|---:|---|
| `scoring_full` | 1 | 1 | 250 | 750 | within |
| `grid_night_close` | 1 | 1 | 100 | 300 | within |
| `phase_commit` | 1 | 2 | 500 | 1,500 | within |
| `archive_write` | 2 | 2 | 2,000 | 6,000 | within |
| `archive_verify` | 1 | 2 | 2,000 | 6,000 | within |
| `manifest_write` | 2 | 2 | 1,000 | 3,000 | within |
| `provider_day` | 17,871 | 19,294 | 120,000 | 360,000 | within |

`comparePerformanceProfile(profile)` → `{ pass: true, failures: [] }` and
`performanceProfileGate(profile, { strict: true })` → `{ pass: true, strict: true }`.
All seven labels were exercised and judged against the committed tolerance.

## Live callers

- `scripts/validity-gates.ts#runProfile` (`:279`, `:287`, strict) — `--profile`.
- `scripts/validity-gates.ts#runSelfCheck` (`:384`, non-strict).
- `scripts/validity-gates.ts#runCollection` (`:692`, strict) — `--collect`.

So the committed baseline is compared by a live release-path caller, not only
by a standalone script.

## Caveat: two disjoint label families

`PERFORMANCE_BUDGETS` has six labels (`tick`, `observation`, `dispatch_round`,
`provider_day`, `catalog_load`, `scoring`) and `PERFORMANCE_BASELINE` has seven
different ones (`scoring_full`, `phase_commit`, `archive_write`,
`archive_verify`, `manifest_write`, `grid_night_close`, `provider_day`). Only
`provider_day` appears in both. A budget failure and a profile p95 therefore
describe mostly different measurements, with no mapping or single table an
agent or operator can read (F-06).

## Status

- Evidence class: `runtime-probed` + `source-verified`
- Outcome: **baseline comparison is real, correct and release-path called; label
  families are disjoint from the budget suite.**
