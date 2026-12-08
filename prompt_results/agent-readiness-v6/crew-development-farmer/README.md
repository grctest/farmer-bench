# The crew-development farmer — agentic readiness audit

Narrow-strategy audit of FarmBench for an AI people-builder: assign production specialties, certify and train workers, cap delegated spend, and run standing duty rosters, over a 365-day season.

## Overall verdict

**Partially functional** (original verdict -> enhanced verdict: Partially functional -> Partially functional, unchanged).

- **Technical support:** The worker-record loop is largely live. `manage_workforce` dispatches hire/roster/spray_duty/run_round/gaps/spend_limit/specialty/status/certify (`tools/registry/workforce.ts:33-289`), specialties enforce skill floors (`engine/workforce.ts#setWorkerSpecialty`, `:944-964`), exams are paid and seeded (`#attemptCertification`, `:970-1114`), spend limits are bounded by `MAX_SPEND_AUTHORITY_CENTS` (`#setSpendLimit`, `:845-847`), rosters materialize at Night (`#advanceStandingDuties` from `engine/delegation.ts:424`), and performance rolls once from `#advanceWorkerPerformanceNight` (`engine/worker-performance.ts:232`). Remaining defects: id-based double/skip scoring, a hire+specialty partial mutation, a missing safety-cert gate for machine work, no retry for missed duties (CW-01…CW-04), and a 120-task cap that fails the day with a harness error (NEW-01).
- **Economic viability:** **Not verifiable.** No fixed-seed 365-day crew-development margin exists; the generic reference year is not persona evidence.

## Enhancement pass

Re-verified all seven original findings against current source: 7 confirmed, 0 corrected, 0 invalidated, 1 new (NEW-01, Critical: the 120-task assignment bound throws a harness error that fails the day). Verdict unchanged; details in `findings-and-fixes.md` and `verification.md`.

## Index

| Stage | Document | Result |
|---|---|---|
| 1 Orientation | `stage-01-orientation.md` | Fully functional |
| 2 Specialties | `stage-02-specialties.md` | Partially functional |
| 3 Certification and training | `stage-03-certification-and-training.md` | Partially functional |
| 4 Spend authority | `stage-04-spend-authority.md` | Partially functional |
| 5 Rosters | `stage-05-rosters.md` | Partially functional |
| 6 Scores | `stage-06-scores.md` | Partially functional |
| 7 Profit | `stage-07-profit.md` | Not verifiable |

Findings: `findings-and-fixes.md`. Verification record: `verification.md`.

## Fixed evidence setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. No dispatcher probe was authorized; runtime is **not re-probed**.
