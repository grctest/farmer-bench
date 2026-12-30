# Stage 12 — Economics, profit, invariants and repeatability

## Scope

Reconcile a fixed-seed 365-day season through field wages, onboarding inefficiency
(1.25×/1.5×), fatigue-driven lost capacity, payroll penalties and workers comp against
crop work actually completed. Repeat a second season to prove ramp completion, skill,
fatigue and soil-test latency state are durable, and prove guard paths fail safely. Report
technical support and economic viability separately.

## Evidence matrix

| Item | Result | Evidence |
|---|---|---|
| wages at field band rates | `hourlyWageCents` stored in band 1500–2600; settlement uses it | source-verified |
| onboarding 1.25×/1.5× applied | `onboardingHoursFactorForWorker`, `VAGUE_HOURS_MULTIPLIER` | source-verified |
| fatigue-driven lost capacity | `workerAvailable` at 90; `bindableCrew` excludes | source-verified |
| payroll penalties | `payrollPenaltyCents` + `payrollPenaltyNight` | source-verified |
| workers comp | `workersCompPremiumCents` in `pay_payroll`; claims at injury | source-verified |
| invariants guard state | `assertStateInvariants` (worker id uniqueness, withholding, delegation bounds) | source-verified |
| invariants survive tick / year | `runTick` invariants; `elapsedHireDays` year wrap | source-verified |
| second-season durability | **not verified** (no probe) | — |
| fixed-seed 365-day terminal state | **not verified** (no probe) | — |
| economic viability | **not established** | — |

## Arithmetic (source-derived, not a runtime claim)

- A new hand with `skill 0.5` and shift 8 provides `1/1.25 = 0.8` crew-hours per hour of
  capacity for 14 days; a vague instruction adds `1.5×` effective hours.
- A 10-hour day adds `5 × 2 = 10` fatigue; three such days without a night below 12
  recovery would reach the 90-point gate. (The nightly recovery of 12 keeps a hand
  available when the day is at 8h; over-shift days can still cross the gate.)
- These are arithmetic consequences of the published constants, not runtime results.

## Findings

- Technical support: **implemented** with six open findings (FW-01..FW-06).
- Economic result: **not re-probed**. Neither generic reference profitability nor one
  seed establishes field-worker profitability.

## Verdict

**not verified** (source-verified structure; no 365-day replay).

## Metadata

Seed none; ruleset standard; opening `standard`; horizon 365 days (source only).
