# Stage 3 — Standing and effect

## Claim under audit

Does persisted standing change real availability and quote from `input_supplier:<id>` rather than a caller label?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `input-market.ts:624-626` | source-verified | `supplierScore/100` availability factor from per-id key |
| `input-market.ts:627-628,737` | source-verified | `reputationServiceFeeMultiplier(supplierScore)` on quote |
| `reputation.ts#reputationPriceMultiplier:106-109`, `#reputationServiceFeeMultiplier:124-126` | source-verified | 50 → 1.0 service fee; 0.5 availability from raw score/100 |
| `input-market.ts:620-623` | source-verified | comment wrong on both numbers (I-02) |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Effective | `place_input_order` | per-id score read | availability + quote | n/a | score persisted | quote/stock | cash ledger | `input-market.ts:624-632` | source-verified |
| Disclosure | comment | n/a | — | n/a | — | stale 0.9 claim | — | `input-market.ts:622-623` | source-verified (gap) |

## Verdict

**Mostly functional.** Availability and price effects are real and state-derived; only the stale comment (**I-02**) is wrong. Runtime not re-probed.

## Regression scenarios

Positive: neutral score gives availability × 0.5 and service fee × 1.0. Negative: the comment must name 0.5/1.0 after I-02.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `PESTICIDE_STORAGE_CENTS_PER_L`, `STORAGE_EFFICACY_HALF_LIFE_DAYS`. Open finding(s) carried here: `I-02`. No runtime provider or full suite was run.
