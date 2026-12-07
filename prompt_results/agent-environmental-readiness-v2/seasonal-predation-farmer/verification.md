# Verification

## Method

- Read the design docs named by the brief (`lat.md/livestock.md`, `lat.md/community-welfare.md`, `lat.md/events-markets.md`, tool-domain/catalog docs) plus the root `README.md`; excluded tests/plans/deferred.
- Traced each stage against source using scoped `grep`/`glob` and targeted `read` in `src/farmbench/engine` and `src/farmbench/tools`.
- No code was modified.

## Evidence checked

| Claim | Evidence |
| --- | --- |
| Seasonal risk is live | `src/farmbench/engine/predation.ts#predationRisk` season formula; `#PREDATOR_PROFILES` |
| Risk view exposed | `src/farmbench/tools/registry/predation.ts` (`action: 'risk'` → `predationRiskView`) |
| Nightly kill/injury settlement | `src/farmbench/engine/predation.ts#advancePredationNight` (movement + head decrement) |
| Night pass invoked | `src/farmbench/engine/labor-system.ts` (`advancePredationNight`) |
| `fox_raid` wired | `src/farmbench/engine/livestock.ts` (`isEventActive(... 'fox_raid')`), `livestock-tick-helpers.ts#applyFoxRaid` |
| Hygiene mutates state | `src/farmbench/engine/predation.ts#checkBarnHygiene`; `tools/registry/predation.ts` (`action: 'hygiene'`) |
| Disease introduction coupling | `src/farmbench/engine/livestock-tick.ts` (`predationIntroductionMultiplier`) |
| Event cap | `src/farmbench/engine/predation.ts#MAX_PREDATION_EVENTS` (24) and the `continue` in `advancePredationNight` |

## Not verified (requires execution)

`bash` is disallowed in this run, so no 365-day fixed-seed run was executed and no head-loss/NAV deltas were measured. Stage-7 expectations are a test plan reasoned from constants, not observed results.

## Confidence

High for wiring and reachability. Medium for calibration/magnitude findings (one head per event, 24-event cap) which follow directly from source but were not measured against a run.
