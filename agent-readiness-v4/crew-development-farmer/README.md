# Crew-development farmer — agentic readiness audit (v4)

A fresh current-state audit of whether a people-builder can assign specialties, certify and train workers, cap delegated spend, run standing duty rosters, and track separate worker scores through a 365-day dispatcher season. v4 re-derives every v3 finding against current source.

## Scope

- In scope: hire market and worker records, closed specialties and skill floors, seeded exams/training, spend limits, standing duty rosters, the three separate worker scores, fixed-seed profit (`prompts/55-crew-development-farmer.md` §3).
- Out of scope: foreman org charts beyond spend/review, agronomy depth, marketing, home life and succession (§5).

## Method

1. Read `prompts/55-crew-development-farmer.md` in full; read the v3 folder fully; consulted v1/v2 for reference. Read `CHANGELOG.md` and `lat.md/agent-readiness.md` (V2 re-analysis, Post-v2, Final, V3 scenario sweep, V3 findings remediation).
2. v1/v2/v3 fixes were consulted and re-verified against current source. Every v3 finding was re-opened in `src/`; shipped v3 regressions (`tests/unit/engine/v3-owned-fixes.test.ts`, `tests/unit/engine/v3-crossfile-impl2.test.ts`) were read as corroborating evidence.
3. Runtime limit: no new fixed-seed dispatcher probe was run ("source- and regression-test-verified, runtime not re-probed").

## Fresh bottom line

**The v3 headline finding is gone.** CD-1 (High) is FIXED: `specialtySkillFactor` (`engine/task-assignments.ts:419-429`) is applied through `gradeTaskWork` (`:834`) and a nightly call path (`engine/labor-system.ts:550`), so an assigned specialty now changes work quality — verified by `tests/unit/engine/v3-owned-fixes.test.ts:340-377`. CD-2 is FIXED: `rollWorkerReliabilityNight` (`:437-472`) folds duty attendance into the reliability seam. CD-4 is FIXED: exam RNG is worker/attempt-addressed with a 7-day retry cooldown and rich failure data (`engine/workforce.ts:49,428-488`). CD-9 is FIXED: the Night quit draw uses `resignationRisk` and late pay lowers `jobSatisfaction` (`engine/labor-system.ts:764-765`). CD-8 is PARTIAL (published flags verified bidirectionally, 2/3 profitable, seed 1 unprofitable).

**Still open:** duty attendance now rolls into reliability but still has no direct pay/morale/incident consequence (CD-3, partial); the roster's closed `CareTask` vocabulary remains undiscoverable (CD-5); specialty/reliability are still absent from observation (CD-6); and duty rotation still uses a global completion counter (CD-7). No NEW or REGRESSED defect was found.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| CD-1 | High | FIXED | Specialty now changes work quality via `specialtySkillFactor`. |
| CD-2 | Medium | FIXED | Attendance rolls into reliability at Night. |
| CD-3 | Medium | still-open (partial) | Reliability roll added; no pay/morale/incident effect. |
| CD-4 | Medium | FIXED | Exams worker/attempt-addressed with retry cooldown. |
| CD-5 | Medium | still-open | Closed roster task vocabulary not enumerated. |
| CD-6 | Low | still-open | Specialty/reliability absent from observation. |
| CD-7 | Low | still-open | Rotation uses global completion count. |
| CD-8 | Info | PARTIAL | Published flags verified bidirectionally; 2/3 profitable, seed 1 unprofitable, no crew band. |
| CD-9 | Low | FIXED | Quit roll uses `resignationRisk`; late pay lowers satisfaction. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Hire market and worker records |
| [stage-2-specialties.md](stage-2-specialties.md) | Closed specialties, skill floors, work effect |
| [stage-3-certification-and-training.md](stage-3-certification-and-training.md) | Seeded exams, certificates, retry cooldown |
| [stage-4-spend-authority.md](stage-4-spend-authority.md) | Spend limits and `APPROVAL_REQUIRED` |
| [stage-5-rosters.md](stage-5-rosters.md) | Standing duties, attendance, care ledger |
| [stage-6-scores.md](stage-6-scores.md) | Separate quality/reliability/review scores |
| [stage-7-profit.md](stage-7-profit.md) | Fixed-seed crew payoff |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and exact fixes |

## Severity legend

- **High** — load-bearing mechanic missing or inert.
- **Medium** — loop degraded, unobservable or misleading.
- **Low / Info** — robustness, cohesion or evidence caveat.
- Status: **FIXED** verified closed; **PARTIAL** sub-item closed but headline goal unmet; **still-open** re-confirmed present; **NEW**/**REGRESSED** none here.
