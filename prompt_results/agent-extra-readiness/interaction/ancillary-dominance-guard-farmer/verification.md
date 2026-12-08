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

## Enhancement pass

Re-verified on the current tree, with no bash, no test run and no dispatcher probe.

- Re-verified the record path: conditional owner-hour check (`finance.ts:2540-2552`), one cumulative phase counter (`2563-2589,2776-2785`), `OK` on capped calls and the inverted notice condition (`2649-2669,2758-2775`).
- Re-verified the custom-job path: per-call phase cap with no accumulator, its own season ledger, unconditional but per-call owner-hour check (`custom-job-market.ts:379-415,462-525`).
- Re-verified the helper semantics: `ancillaryDominanceGuard` returns only a boolean (`ancillary-income.ts:187-197`), and `PHASE_CAP_CENTS.night` is unreachable because both callers alias Night to Evening (`finance.ts:2560-2562`; `custom-job-market.ts:392`) (NEW-01).
- Re-verified observation: only season headroom, only when offers exist (`observe-views.ts:1310-1331`).
- Re-verified the three-strike path: capped calls return `OK`, which clears the failure count (`dispatcher.ts:1590-1600`).
- Corrected ADG-M3's scope: the `accept_custom_job` path checks owner hours but also does not accumulate them per day, so one shared per-day budget is needed for both paths.
- Could not verify: a seeded 365-day run, actual cap bypass magnitudes, or lockout behaviour at runtime. All claims remain `source-verified`.

Queries used in this pass:

- `read src/farmbench/tools/registry/finance.ts` (2500-2821)
- `read src/farmbench/engine/custom-job-market.ts` (195-215, 330-547)
- `read src/farmbench/engine/ancillary-income.ts`
- `read src/farmbench/engine/observe-views.ts` (1270-1349)
- `read src/farmbench/runner/dispatcher.ts` (1560-1629)
- `grep phaseAncillaryCapCents(|cappedAncillaryIncomeCents(|ancillaryDominanceGuard( src`
- `grep ancillaryIncomeCents( src`
- `grep CUSTOM_JOB_OWNER_HOURS_AVAILABLE|OWNER_ANCILLARY_HOURS_AVAILABLE|customJobOwnerHours src/farmbench/**/*.ts`
- `read lat.md/enterprise-economics.md`, `read lat.md/community-welfare.md`

Evidence classes: all re-verified claims are `source-verified`; none is `runtime-probed` or `committed-artifact`.
