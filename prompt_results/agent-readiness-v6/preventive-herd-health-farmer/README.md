# Preventive herd-health farmer - agentic readiness audit

Persona: a preventive-medicine veterinarian whose edge is scheduled care (vaccination, pregnancy
check, lameness scoring, faecal egg counts, somatic-cell tests) plus a working vaccine cold chain,
played for a full 365-day season through the public tool surface.

## Overall verdict

**Partially functional.** (original verdict -> enhanced verdict: Partially functional -> Partially
functional. The enhancement pass confirmed all five original findings and added three; the two new
Medium defects are still seam/cold-chain accounting gaps, not core-loop blockers.)

### Enhancement pass

Counts: 5 confirmed / 0 corrected / 0 invalidated / 3 new. Enhanced severity totals: Medium 4,
Low 4, High 0, Critical 0 (see the summary table below for the original counts and
[findings-and-fixes.md](findings-and-fixes.md#enhancement-pass-summary) for dispositions). Every
original finding re-verified in source; no runtime was re-probed. Three fixes were assessed as
needing improvement (PHH-B, PHH-C, PHH-D); PHH-A and PHH-E fixes are valid as written.

- **Technical result:** the preventive-health tech tree is exposed, reachable, and executes
  through real handlers. Scheduling, due gating, diagnostics, care stamping, veterinary charges,
  disease introduction risk from coverage, quarantine sale blocks, Night cold-chain warming, and
  observation alerts all have live callers. Two seam gaps and one cold-chain accounting gap keep
  it from being fully functional.
- **Economic result:** **not verifiable** from source. Cost posting is balanced and real, but
  whether a full-programme season out-earns a deliberate-gap season depends on seeded disease
  draws that were not re-probed (no dispatcher probe authorized).

## Fixed evidence setup

- Seed: 42 (not re-probed)
- Ruleset: current ruleset in the workspace
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- Runtime: **not re-probed** (source-only audit; no `bun test`, no check chain, no provider, no
  dispatcher probe).

## Stage documents

| # | Stage | Document | Result |
|---|-------|----------|--------|
| 1 | Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Functional |
| 2 | Scheduling | [stage-2-scheduling.md](stage-2-scheduling.md) | Functional (one report drift) |
| 3 | Diagnostics | [stage-3-diagnostics.md](stage-3-diagnostics.md) | Partially functional |
| 4 | Vaccination routing | [stage-4-vaccination-routing.md](stage-4-vaccination-routing.md) | Partially functional |
| 5 | Cold chain | [stage-5-cold-chain.md](stage-5-cold-chain.md) | Partially functional |
| 6 | Coverage | [stage-6-coverage.md](stage-6-coverage.md) | Partially functional |
| 7 | Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable (source) |

## Findings summary

Ranked detail in [findings-and-fixes.md](findings-and-fixes.md).

| Severity | Count |
|----------|-------|
| Critical | 0 |
| High | 0 |
| Medium | 2 |
| Low | 3 |

## Verification

See [verification.md](verification.md) for the rg queries, evidence classes, and what was and was
not established.
