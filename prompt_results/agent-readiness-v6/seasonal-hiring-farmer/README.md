# Seasonal-hiring farmer - agent-readiness audit

Entity: `prompts/scenario-prompts/87-seasonal-hiring-farmer.md`.
Source audited: current `/workspace/farmer-bench/src/farmbench` on 2026-12-13.
No dispatcher probe was authorized; runtime behavior is **not re-probed**.
Claims are **source-verified** unless labelled otherwise.

## Verdict

**Overall: Partially functional.**

- **Technical support: partially functional.** The hire market, wage bands,
  ramp, morale/quit pass, payroll and comp are live and mostly
  state-derived. But a caller-declared season phase prices hiring instead of
  the clock, no-show odds remain caller-authored without a market ceiling,
  and the Night emergency resolver posts no loss or overtime cash.
- **Economic result: not established.** No fixed-seed season was run.

## Fixed setup

Seed 42, standard ruleset, standard opening scenario, 365-day horizon -
recorded; runtime not re-probed.

## Documents

| File | Stage |
| --- | --- |
| [01-orientation.md](01-orientation.md) | 1. Orientation |
| [02-market-timing.md](02-market-timing.md) | 2. Market timing |
| [03-onboarding.md](03-onboarding.md) | 3. Onboarding |
| [04-morale-retention.md](04-morale-retention.md) | 4. Morale and retention |
| [05-payroll.md](05-payroll.md) | 5. Payroll |
| [06-emergencies.md](06-emergencies.md) | 6. Emergencies |
| [07-profit.md](07-profit.md) | 7. Profit |
| [findings-and-fixes.md](findings-and-fixes.md) | all |
| [verification.md](verification.md) | method and limits |

## Headline findings

- **High SH-01** - `hire_worker` prices surge, pool size and the candidate
  from a caller-declared `seasonPhase` instead of the clock, and echoes that
  phase in `ignoredArgs` even though it was used
  (`tools/registry/labor.ts:362-400, 600-608, 673-696`).
- **High SH-02** (prior H-02, still open) - with no candidate index, a caller
  may declare `noShowProb` as low as 0 independently of reliability
  (`labor.ts:527-578`).
- **High SH-03** (prior H-01, only partly closed) - a Night caller for
  `resolveNightEmergency` now exists (`labor-system.ts:570`), but it posts no
  overtime cash and applies none of the uncovered losses; the public tool
  does both (`labor.ts:1663-1872`).
- **Medium SH-04** - the public resolver trusts caller `wageCentsPerHour` and
  `hoursNeeded` and has no once-key, so a cheap call can clear a covered
  emergency and repeats duplicate the notice id.
- **Medium SH-05** - a candidate `index` outside the pool is silently
  clamped instead of refused (`labor.ts:383-390`).
