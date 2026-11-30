# Stage 6 — Calving (advanced-reproduction farmer)

**Stage verdict: Fully functional.** Assisted conceptions enter the ordinary gestation/birth path exactly once, with colostrum reserves and herd value.

## Evidence matrix

| Claim | Source symbol / file | Evidence class | Status |
|---|---|---|---|
| Gestation window and birth processing | `livestock-breeding.ts#BREEDING_WINDOWS`, `#advanceHerdGestation` | source-verified | pass |
| Birth recorded through live tick | `livestock-tick.ts#advanceHerdForTick`, `livestock-nutrition.ts#recordHerdBirth` | source-verified | pass |
| Assisted pregnancy enters path once | parturition row `forecastOnly:true` in `transferEmbryo` (`advanced-reproduction.ts:405`); real authority is `breeding.daysBred` | source-verified | pass |
| colostrum reserves | `livestock-nutrition.ts#giveColostrum`, `COLOSTRUM_WINDOW_DAYS` | source-verified | pass |

## Complete trace

- **Public tools:** no calving tool; result observed via `get_herd_status`.
- **Registration / availability:** n/a (Night/tick systems).
- **Handler → engine:** `advanceHerdGestation` → `recordHerdBirth` within `advanceHerdForTick`.
- **Scheduler / Night caller:** Night breeding pass; labour system `createLaborSystem`/`runNightDomainPasses`.
- **Persisted state / invariants:** breeding days, calf records, colostrum; `assertStateInvariants:115`.
- **Observation / alert:** herd status reflects productive head.
- **Ledger / NAV:** herd value via `scoreFarmRun:968`.
- **Repeatability:** second protocol cycle can produce a second conception.

No open finding at this stage. AR-03 concerns only the *probability* of conception, not the birth path.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) AR-03 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty`, `src/farmbench/engine/livestock-breeding.ts#gestationLossProbability`.
Changed files: `src/farmbench/engine/livestock-breeding.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`, `src/farmbench/engine/livestock-cohorts.ts`. Historical stage analysis above is retained; no runtime probe was run.
