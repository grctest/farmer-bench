# Gate 10 — Repeatable and economical (canola)

Verdict: **Not verifiable at runtime**; source support is **Partial** (source-derived; not re-probed).

A second season (two-year rotation) is supported by the state model, but no 730-day run was executed, so "terminates without harness faults" and the realized economics cannot be proven here.

## Trace tuple

| Tuple field | Evidence |
|---|---|
| Public tool/action and schema | `plant_field`, `harvest_field`, `end_day`, `end_phase`, `get_season_manifest`, `sell_spot`, `settle_elevator`. |
| Registration and availability predicate | `TOOL_REGISTRY` / `availableToolsForState`; horizon is a run config (`src/farmbench/runner/results.ts` `horizonDays` 1–3650). |
| Handler | planting/harvest/clock handlers. |
| Engine mutation | second-year planting after rollover; `clock.ts#advancePhase:100-131`. |
| Scheduler/Night caller | scheduler and market Night run every year. |
| Persisted state | year-scoped and carried state (Gate 5); harvest summaries retained four crop years (`harvest-summary.ts#HARVEST_SUMMARY_RETENTION_YEARS`). |
| Observation/alert | planting-window deadlines for the current year (`work-order-planning.ts#plantingWindowDeadlines:306`). |
| Recovery action | Gate 7. |
| Buyer/disposal gate | Gate 8. |
| Ledger/NAV settlement | Gate 9; season scoring reads terminal NAV (`scoring.ts#scoreFarmRun:1291`). |
| Exact source symbol | See rows. |
| Evidence class | source-verified for structure; **not verifiable** for termination. |

## Repeatability checks (source only)

| Check | Result | Evidence |
|---|---|---|
| Two-year rotation possible | Yes: canola rotation interval is 2 (`crop-quality.ts#ROTATION_INTERVAL_YEARS`), and history is bounded to four seasons. A second canola after one intervening crop earns no interval-short warning; back-to-back canola earns the interval penalty. | `crop-quality.ts:1672-1690`, `field-history.ts#rotationAcceptance:149` |
| Year rollover does not reset the farm | Yes (Gate 5). | `clock.ts:100-131` |
| Guard paths fail safely | Unknown crop → `UNKNOWN_CROP`; invalid seed population → `VALIDATION_ERROR`; post-deadline plant → `void_uninsured` ×0.7 not a crash (`timing-curves.ts#FINAL_PLANTING_VOID_FACTOR:1033`); duplicate harvest completion throws a typed `TypeError`. | `registry-work-order-planting.ts`; `timing-curves.ts`; `crop-completion-harvest.ts:601-607` |
| Support cost separate from viability | Seed, hive, fuel, drying and storage charges are ledger costs; viability is the NAV/cash outcome. | `ledger.ts`; `scoring.ts` |
| 730-day run executed | **No.** | non-re-probed statement |

## Economics (source arithmetic, not realized)

- Ceiling yield at the true final stand: `60 bu/ac × 0.65 = 39 bu/ac` (`crop-completion.ts:1022-1026`; `canola.json:33-43`).
- Gross at the catalog quote: `39 × 1,050¢ = $409.50/ac`.
- Provisional seed charge: `60 × 1050 × 0.10 = $63/ac` (`crop-valuation.ts#provisionalCropSeedCostCents:21-38`; `catalog/economics.ts#FLOOR_PRICED_SEED_COST_SHARE` = 0.1).
- Growing-crop valuation harvest reserve: `20% × 39 × 1050 = $81.90/ac` (`crop-valuation.ts#PROVISIONAL_HARVEST_COST_RATE` = 0.2).
- Hive value is bounded: canola sensitivity 0.5, 0.5 hives/ac required, so the pollination factor spans 0.925–1.075 (`bees.ts:594-713`).
- These are catalog inputs and formulas, not a realized budget; weather, grade, storage loss, fees and taxes can dominate the outcome.
