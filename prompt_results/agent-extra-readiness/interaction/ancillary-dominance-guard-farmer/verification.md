# Verification

## What was verified (source-verified)

- Live caller chain for the cap helpers: `record_ancillary_income` → `ancillaryIncomeCents`, `ancillaryDominanceGuard`, `phaseAncillaryCapCents`, `seasonAncillaryRemainingCents`, `cappedAncillaryIncomeCents` (`finance.ts:2554-2589`); `acceptCustomJob` → same helpers (`custom-job-market.ts:405-415`).
- Cumulative per-phase cap exists **only** on the record path (`finance.ts:2571-2589`).
- Capped-but-accepted calls post real cash/`custom_work` receivable (`finance.ts:2671-2750`).
- Capped calls return `OK`, so the three-strike lock (`dispatcher.ts:1590-1600`) never fires on them.
- Independent season counters on the two paths (`finance.ts:2563-2565` vs `custom-job-market.ts:393-404`).
- Observation surfaces only season remaining room, conditionally (`observe-views.ts:1310-1331`).

## What was not verified

- No seeded 365-day run was executed. Runtime is **not re-probed**; the environment forbids a dispatcher probe and no model provider was invoked.
- Economic magnitude of the H1/H2 bypass in a real season is not measured, only shown by source arithmetic.

## rg/grep queries used (scoped to src/farmbench and lat.md)

- `ancillaryDominanceGuard|cappedAncillaryIncomeCents|phaseAncillaryCapCents|seasonAncillaryRemainingCents|ancillaryIncomeCents` in `src/farmbench/**/*.ts`
- `record_ancillary_income|ancillary` in `src/farmbench/tools/**/*.ts`
- `failureCounts|lockedCalls|LIMIT_REACHED` in `src/farmbench/runner/**/*.ts`
- `OWNER_ANCILLARY_HOURS_AVAILABLE|ANCILLARY_DOMINANCE_NOTICE_CODE` in `src/farmbench/**/*.ts`
- `ancillary|customHire` in `src/farmbench/engine/observe-views.ts`

## Evidence summary

| ID | Severity | Class | Symbol |
|---|---|---|---|
| ADG-H1 | High | source-verified | `custom-job-market.ts:411-415` |
| ADG-H2 | High | source-verified | `finance.ts:2563-2565` vs `custom-job-market.ts:393-404` |
| ADG-M1 | Medium | source-verified | `ancillary-income.ts:187-197` |
| ADG-M2 | Medium | source-verified | `finance.ts:2758-2775` |
| ADG-M3 | Medium | source-verified | `finance.ts:2540-2552` |
| ADG-L1 | Low | source-verified | `observe-views.ts:1310-1331` |

## Fixed setup

Seed 42, `realism_v1`, "standard diversified farm", 365 days. Runtime not re-probed.
