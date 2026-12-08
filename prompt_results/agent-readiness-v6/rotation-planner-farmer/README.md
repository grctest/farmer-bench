# The rotation-planner farmer

Rotation architect: sequence multi-field, multi-season crop series to maximise
diversity, dodge tight-rotation penalties, and keep every field acceptable.

## Overall verdict

**Partially functional -> Partially functional** (re-verified against current source; no
change warranted).

- **Technical result:** Field history, plan recording/readout, planting-time
  rotation acceptance (opt-in strict), and live rotation quality/penalty
  factors are wired. Gaps: the public `record_crop_plan` handler never forwards
  `amend`; `rotationDiversityIndex` has no live production caller; several
  zone/planting rotation helpers are advisory-only.
- **Economic result:** **Not established.** No dispatcher probe was authorized;
  runtime is not re-probed. Diverse vs tight sequences cannot be priced from
  source alone.

Setup for every claim: seed 42, current ruleset, "standard diversified farm",
365 days.

## Stage index

| Stage | Document | Verdict |
| --- | --- | --- |
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional (source) |
| 2 Planning | [stage-2-planning.md](stage-2-planning.md) | Partially functional |
| 3 Acceptance | [stage-3-acceptance.md](stage-3-acceptance.md) | Partially functional |
| 4 Diversity | [stage-4-diversity.md](stage-4-diversity.md) | Partially functional |
| 5 Penalties | [stage-5-penalties.md](stage-5-penalties.md) | Fully functional (source) |
| 6 Amendment | [stage-6-amendment.md](stage-6-amendment.md) | Partially functional |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md): Medium R-01, R-06; Low
R-07, R-08, R-09. R-02 was not reproduced.

## Enhancement pass

Verdict: `Partially functional -> Partially functional`. Counts: confirmed 5
(R-01, R-06, R-07, R-08, R-09), corrected 0, invalidated 0, new 0; R-02 re-confirmed not
reproducible. Runtime not re-probed. Note: the prompt's "Still open (High) R-01" and its
`agronomy.ts:1507` reference are stale; current source shows advisory-by-default
(Medium) and the live call at `agronomy.ts:2035`. See
[findings-and-fixes.md](findings-and-fixes.md#enhancement-pass-summary).
